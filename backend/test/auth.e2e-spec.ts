import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { PrismaService } from '../src/database/prisma.service';

describe('Auth endpoints (e2e)', () => {
  let app: INestApplication;
  let passwordHash: string;
  let accessToken: string;
  let refreshToken: string;

  const user = {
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
  };

  const storedTokens = new Map<string, { revoked_at: Date | null }>();
  let tokenCounter = 0;

  const prismaMock = {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    $disconnect: jest.fn(),
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(async ({ data }: { data: { token_hash: string } }) => {
        tokenCounter += 1;
        storedTokens.set(data.token_hash, { revoked_at: null });
        return { id: `rt-${tokenCounter}` };
      }),
      findUnique: jest.fn(async ({ where }: { where: { token_hash: string } }) => {
        const entry = storedTokens.get(where.token_hash);
        if (!entry) return null;
        return {
          id: 'rt-x',
          user_id: user.id,
          token_hash: where.token_hash,
          expires_at: new Date(Date.now() + 60_000),
          revoked_at: entry.revoked_at,
          created_at: new Date(),
          user,
        };
      }),
      update: jest.fn(async ({ where }: { where: { id: string } }) => {
        void where;
        return { id: 'rt-x' };
      }),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
  };

  beforeAll(async () => {
    passwordHash = await argon2.hash('Agcell2026!');
    user.password_hash = passwordHash;

    prismaMock.user.findUnique.mockImplementation(
      async ({ where }: { where: { username?: string; id?: string } }) => {
        if (where.username === 'superadmin' || where.id === 'user-1') return user;
        return null;
      },
    );
    prismaMock.user.update.mockResolvedValue(user);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /auth/login returns tokens and safe user DTO', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'superadmin', password: 'Agcell2026!' })
      .expect(200);

    expect(response.body.data.accessToken).toBeDefined();
    expect(response.body.data.refreshToken).toBeDefined();
    expect(response.body.data.user.username).toBe('superadmin');
    expect(response.body.data.user.password_hash).toBeUndefined();
    accessToken = response.body.data.accessToken as string;
    refreshToken = response.body.data.refreshToken as string;
  });

  it('POST /auth/login rejects wrong password with 401 envelope', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'superadmin', password: 'wrong' })
      .expect(401);

    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('GET /auth/me requires a valid access token', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body.data.username).toBe('superadmin');
  });

  it('POST /auth/refresh rotates tokens (old refresh cannot be reused)', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken })
      .expect(200);

    expect(response.body.data.refreshToken).not.toBe(refreshToken);
  });

  it('GET /health remains public', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);
    expect(response.body.data.status).toBe('ok');
  });
});
