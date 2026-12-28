import {
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { AuthUser } from '../types/auth-user';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

const ACCESS_SECRET = 'test-access-secret-must-be-at-least-32-characters';

function makeReflector(values: Record<string, unknown>): Reflector {
  const reflector = {
    getAllAndOverride: jest.fn((key: string) => values[key]),
  };
  return reflector as unknown as Reflector;
}

function makeContext(request: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const jwtService = new JwtService({});
  const config = {
    get: jest.fn(() => ACCESS_SECRET),
  } as unknown as ConfigService;

  it('allows @Public routes without a token', async () => {
    const guard = new JwtAuthGuard(
      jwtService,
      config,
      makeReflector({ [IS_PUBLIC_KEY]: true }),
    );
    await expect(guard.canActivate(makeContext({ headers: {} }))).resolves.toBe(true);
  });

  it('rejects requests without Bearer token', async () => {
    const guard = new JwtAuthGuard(jwtService, config, makeReflector({}));
    await expect(
      guard.canActivate(makeContext({ headers: {} })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('attaches AuthUser from a valid access token', async () => {
    const token = await jwtService.signAsync(
      {
        sub: 'u1',
        username: 'raka',
        name: 'Raka',
        role: UserRole.SELLER,
        sellerGroup: 'REGULAR_SELLER',
        type: 'access',
      },
      { secret: ACCESS_SECRET, expiresIn: '15m' },
    );
    const request: Record<string, unknown> = {
      headers: { authorization: `Bearer ${token}` },
    };
    const guard = new JwtAuthGuard(jwtService, config, makeReflector({}));
    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true);
    expect(request.user).toMatchObject({
      id: 'u1',
      username: 'raka',
      role: UserRole.SELLER,
    });
  });

  it('rejects token signed with wrong secret', async () => {
    const token = await jwtService.signAsync(
      {
        sub: 'u1',
        username: 'raka',
        name: 'Raka',
        role: UserRole.SELLER,
        sellerGroup: null,
        type: 'access',
      },
      {
        secret: 'another-secret-that-is-also-long-enough-1234',
        expiresIn: '15m',
      },
    );
    const guard = new JwtAuthGuard(jwtService, config, makeReflector({}));
    await expect(
      guard.canActivate(
        makeContext({ headers: { authorization: `Bearer ${token}` } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });
});

describe('RolesGuard', () => {
  const seller: AuthUser = {
    id: 'u1',
    username: 'raka',
    name: 'Raka',
    role: UserRole.SELLER,
    sellerGroup: null,
  };

  it('allows any authenticated user when no @Roles is set', () => {
    const guard = new RolesGuard(makeReflector({}));
    expect(guard.canActivate(makeContext({ user: seller }))).toBe(true);
  });

  it('allows matching role and rejects others with 403', () => {
    const admin: AuthUser = { ...seller, role: UserRole.SUPER_ADMIN };
    const allowed = new RolesGuard(
      makeReflector({ [ROLES_KEY]: [UserRole.SUPER_ADMIN] }),
    );
    expect(allowed.canActivate(makeContext({ user: admin }))).toBe(true);

    const denied = new RolesGuard(
      makeReflector({ [ROLES_KEY]: [UserRole.SUPER_ADMIN] }),
    );
    expect(() => denied.canActivate(makeContext({ user: seller }))).toThrow(
      ForbiddenException,
    );
  });
});
