import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { SellerGroup, UserRole, type User } from '@prisma/client';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';

const ACCESS_SECRET = 'test-access-secret-must-be-at-least-32-characters';
const REFRESH_SECRET = 'test-refresh-secret-must-be-at-least-32-characters';

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    username: 'superadmin',
    name: 'Owner / Super Admin',
    role: UserRole.SUPER_ADMIN,
    seller_group: null,
    password_hash: '',
    target_margin: 0n,
    active: true,
    last_login_at: null,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  } as User;
}

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: { findUnique: jest.Mock; update: jest.Mock };
    refreshToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
  };
  let jwtService: JwtService;

  beforeAll(async () => {
    const passwordHash = await argon2.hash('Agcell2026!');
    const user = makeUser({ password_hash: passwordHash });

    prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(user),
        update: jest.fn().mockResolvedValue(user),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 'rt-1' }),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({ id: 'rt-1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    jwtService = new JwtService({});
    const config = {
      getOrThrow: jest.fn((key: string) =>
        key === 'JWT_ACCESS_SECRET' ? ACCESS_SECRET : REFRESH_SECRET,
      ),
      get: jest.fn((_key: string, fallback?: string) => fallback),
    } as unknown as ConfigService;

    service = new AuthService(
      prisma as unknown as ConstructorParameters<typeof AuthService>[0],
      jwtService,
      config,
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.update.mockResolvedValue(makeUser());
    prisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' });
    prisma.refreshToken.update.mockResolvedValue({ id: 'rt-1' });
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });
  });

  it('logs in with correct password and returns tokens + safe user DTO', async () => {
    const result = await service.login({
      username: 'superadmin',
      password: 'Agcell2026!',
    });

    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
    expect(result.tokenType).toBe('Bearer');
    expect(result.user).toEqual({
      id: 'user-1',
      username: 'superadmin',
      name: 'Owner / Super Admin',
      role: UserRole.SUPER_ADMIN,
      sellerGroup: null,
    });
    expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: { last_login_at: expect.any(Date) },
      }),
    );
  });

  it('rejects wrong password with generic message', async () => {
    await expect(
      service.login({ username: 'superadmin', password: 'wrong' }),
    ).rejects.toThrow(new UnauthorizedException('Username atau password salah.'));
  });

  it('rejects unknown and inactive users with the same generic message', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.login({ username: 'nobody', password: 'x' }),
    ).rejects.toThrow('Username atau password salah.');

    prisma.user.findUnique.mockResolvedValueOnce(makeUser({ active: false }));
    await expect(
      service.login({ username: 'superadmin', password: 'Agcell2026!' }),
    ).rejects.toThrow('Username atau password salah.');
  });

  it('rotates refresh token and revokes the presented one', async () => {
    const login = await service.login({
      username: 'superadmin',
      password: 'Agcell2026!',
    });
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      user_id: 'user-1',
      token_hash: 'hash',
      expires_at: new Date(Date.now() + 60_000),
      revoked_at: null,
      created_at: new Date(),
      user: makeUser(),
    });

    const rotated = await service.refresh(login.refreshToken);

    expect(rotated.refreshToken).not.toBe(login.refreshToken);
    expect(prisma.refreshToken.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'rt-1' } }),
    );
  });

  it('treats reuse of a revoked refresh token as theft and revokes all tokens', async () => {
    const login = await service.login({
      username: 'superadmin',
      password: 'Agcell2026!',
    });
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      user_id: 'user-1',
      token_hash: 'hash',
      expires_at: new Date(Date.now() + 60_000),
      revoked_at: new Date(),
      created_at: new Date(),
      user: makeUser({ seller_group: SellerGroup.CORE_TEAM }),
    });

    await expect(service.refresh(login.refreshToken)).rejects.toThrow(
      'Refresh token sudah tidak berlaku.',
    );
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { user_id: 'user-1', revoked_at: null },
      }),
    );
  });

  it('rejects an access token presented as refresh token', async () => {
    const login = await service.login({
      username: 'superadmin',
      password: 'Agcell2026!',
    });
    await expect(service.refresh(login.accessToken)).rejects.toThrow(
      'Refresh token tidak valid.',
    );
  });
});
