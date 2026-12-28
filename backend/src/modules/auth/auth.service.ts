import { createHash, randomUUID } from 'node:crypto';
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import type { AuthUser } from '../../common/types/auth-user';
import { parseDurationMs } from '../../common/utils/serialize-bigint';
import type { LoginDto } from './dto/login.dto';
import type {
  AccessTokenPayload,
  AuthTokenResponse,
  RefreshTokenPayload,
} from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private toAuthUser(user: User): AuthUser {
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      sellerGroup: user.seller_group,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private accessSecret(): string {
    return this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
  }

  private refreshSecret(): string {
    return this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
  }

  private async issueTokens(user: User): Promise<AuthTokenResponse> {
    const authUser = this.toAuthUser(user);
    const accessTtl = this.configService.get<string>('JWT_ACCESS_TTL', '15m');
    const refreshTtl = this.configService.get<string>('JWT_REFRESH_TTL', '7d');
    const jti = randomUUID();

    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      sellerGroup: user.seller_group,
      type: 'access',
    };
    const refreshPayload: RefreshTokenPayload = {
      ...accessPayload,
      type: 'refresh',
      jti,
    };

    const toSeconds = (ttl: string, fallbackMs: number) =>
      Math.max(1, Math.floor(parseDurationMs(ttl, fallbackMs) / 1000));
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.accessSecret(),
        expiresIn: toSeconds(accessTtl, 15 * 60_000),
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.refreshSecret(),
        expiresIn: toSeconds(refreshTtl, 7 * 86_400_000),
      }),
    ]);

    const refreshExpiresAt = new Date(
      Date.now() + parseDurationMs(refreshTtl, 7 * 86_400_000),
    );

    await this.prisma.refreshToken.create({
      data: {
        user_id: user.id,
        token_hash: this.hashToken(refreshToken),
        expires_at: refreshExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: accessTtl,
      user: authUser,
    };
  }

  async login(dto: LoginDto): Promise<AuthTokenResponse> {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username.trim().toLowerCase() },
    });

    // Single generic message: never reveal whether user exists / is inactive.
    if (!user || !user.active) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    const passwordOk = await argon2.verify(user.password_hash, dto.password);
    if (!passwordOk) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { last_login_at: new Date() },
    });

    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<AuthTokenResponse> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        refreshToken,
        { secret: this.refreshSecret() },
      );
    } catch {
      throw new UnauthorizedException('Refresh token tidak valid.');
    }
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Refresh token tidak valid.');
    }

    const stored = await this.prisma.refreshToken.findUnique({
      where: { token_hash: this.hashToken(refreshToken) },
      include: { user: true },
    });
    if (!stored) {
      throw new UnauthorizedException('Refresh token tidak valid.');
    }

    // Reuse of an already-rotated token: treat as theft, revoke everything.
    if (stored.revoked_at) {
      await this.prisma.refreshToken.updateMany({
        where: { user_id: stored.user_id, revoked_at: null },
        data: { revoked_at: new Date() },
      });
      throw new UnauthorizedException('Refresh token sudah tidak berlaku.');
    }

    if (stored.expires_at.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token sudah kedaluwarsa.');
    }

    const user = stored.user;
    if (!user.active) {
      throw new UnauthorizedException('Akun dinonaktifkan.');
    }

    // Rotate: revoke presented token, issue a fresh pair.
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked_at: new Date() },
    });

    return this.issueTokens(user);
  }

  async logout(refreshToken: string | undefined): Promise<{ loggedOut: true }> {
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { token_hash: this.hashToken(refreshToken), revoked_at: null },
        data: { revoked_at: new Date() },
      });
    }
    return { loggedOut: true };
  }

  async getMe(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.active) {
      throw new UnauthorizedException('User tidak ditemukan atau tidak aktif.');
    }
    return this.toAuthUser(user);
  }
}
