import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { SellerGroup, UserRole } from '@prisma/client';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { PrismaService } from "../../database/prisma.service";
import type { AuthUser } from '../types/auth-user';

interface AccessTokenPayload {
  sub: string;
  username: string;
  name: string;
  role: UserRole;
  sellerGroup: SellerGroup | null;
  type?: string;
}

/**
 * Verifies `Authorization: Bearer <access-token>` on every route unless the
 * handler is marked `@Public()`. Registered globally in AppModule.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedException("Access token is required.");
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw new UnauthorizedException("Access token is required.");
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.configService.get<string>("JWT_ACCESS_SECRET"),
      });
    } catch {
      throw new UnauthorizedException("Invalid or expired access token.");
    }

    if (payload.type && payload.type !== "access") {
      throw new UnauthorizedException("Invalid token type.");
    }

    const account = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { active: true, role: true, seller_group: true },
    });
    if (!account?.active) {
      throw new UnauthorizedException('Akun sudah tidak aktif.');
    }

    request.user = {
      id: payload.sub,
      username: payload.username,
      name: payload.name,
      role: account.role,
      sellerGroup: account.seller_group ?? null,
    } satisfies AuthUser;

    return true;
  }
}
