import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UnitCategory, UnitStatus, UnitVisibility, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { PrismaService } from '../src/database/prisma.service';

describe('Units endpoints (e2e)', () => {
  let app: INestApplication;
  let superAdminToken: string;
  let regularSellerToken: string;
  let coreTeamToken: string;

  const iboxUnit = {
    id: 'u_test_1',
    series: 'iPhone 15',
    model: 'iPhone 15 Pro Max',
    color: 'Natural Titanium',
    storage: '256GB',
    category: UnitCategory.IBOX,
    region_code: 'PA/A',
    imei_1: '356938035643809',
    imei_2: null,
    serial_number: 'DN380AG',
    condition: 'Like New (99%)',
    battery_health: 94,
    cycle_count: 168,
    completeness: 'Fullset Ori',
    warranty_status: 'Garansi Aktif',
    warranty_expiry: new Date('2027-08-15'),
    imei_reg_status: null,
    sim_status: null,
    locked_carrier: null,
    carrier_setting_status: null,
    carrier_notes: null,
    uses_rsim: null,
    current_connectivity: [],
    activation_status: null,
    post_activation_connectivity: null,
    post_activation_badge: 'ESTIMASI',
    capital_cost: 8000000n,
    additional_cost: 0n,
    official_setor: 10500000n,
    initial_margin: 2500000n,
    posting_price: 11200000n,
    minimum_price: 10200000n,
    market_price_min: 10400000n,
    market_price_max: 11500000n,
    actual_selling_price: null,
    actual_store_profit: 0n,
    status: UnitStatus.AVAILABLE,
    visibility: UnitVisibility.TAMPIL_KE_SELLER,
    location: 'Etalase Utama',
    internal_notes: 'Unit baru masuk.',
    warranty_days: 30,
    warranty_start_at: null,
    warranty_end_at: null,
    is_deleted: false,
    sold_by: null,
    sold_by_name: null,
    customer_id: null,
    supplier_id: 'sup_1',
    supplier_name: 'PT Erajaya',
    batch_id: 'po_1',
    created_at: new Date('2026-12-01'),
    updated_at: new Date('2026-12-01'),
  };

  const interUnit = {
    ...iboxUnit,
    id: 'u_test_2',
    category: UnitCategory.INTER,
    region_code: 'LL/A',
    sim_status: 'LOCKED' as const,
    locked_carrier: 'AT&T',
  };

  const prismaMock = {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    $disconnect: jest.fn(),
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    phoneUnit: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    supplier: {
      findUnique: jest.fn(),
    },
  };

  beforeAll(async () => {
    const passwordHash = await argon2.hash('TestPass123!');

    const superAdmin = {
      id: 'sa-test',
      username: 'superadmin',
      name: 'Super Admin Test',
      role: UserRole.SUPER_ADMIN,
      seller_group: null,
      password_hash: passwordHash,
      target_margin: 0n,
      active: true,
      last_login_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    };

    const regularSeller = {
      id: 'raka-test',
      username: 'raka',
      name: 'Raka Test',
      role: UserRole.SELLER,
      seller_group: 'REGULAR_SELLER' as const,
      password_hash: passwordHash,
      target_margin: 1750000n,
      active: true,
      last_login_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    };

    const coreTeam = {
      id: 'alvin-test',
      username: 'alvin',
      name: 'Alvin Test',
      role: UserRole.SELLER,
      seller_group: 'CORE_TEAM' as const,
      password_hash: passwordHash,
      target_margin: 8000000n,
      active: true,
      last_login_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    };

    prismaMock.user.findUnique.mockImplementation(
      async ({ where }: { where: { username?: string; id?: string } }) => {
        if (where.username === 'superadmin' || where.id === 'sa-test')
          return superAdmin;
        if (where.username === 'raka' || where.id === 'raka-test')
          return regularSeller;
        if (where.username === 'alvin' || where.id === 'alvin-test')
          return coreTeam;
        return null;
      },
    );
    prismaMock.user.update.mockImplementation(async ({ where }) => {
      if (where.id === 'sa-test') return superAdmin;
      if (where.id === 'raka-test') return regularSeller;
      if (where.id === 'alvin-test') return coreTeam;
      return null;
    });

    let tokenCounter = 0;
    prismaMock.refreshToken.create.mockImplementation(async () => {
      tokenCounter += 1;
      return { id: `rt-test-${tokenCounter}` };
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    const saLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'superadmin', password: 'TestPass123!' })
      .expect(200);
    superAdminToken = saLogin.body.data.accessToken as string;

    const rakaLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'raka', password: 'TestPass123!' })
      .expect(200);
    regularSellerToken = rakaLogin.body.data.accessToken as string;

    const alvinLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'alvin', password: 'TestPass123!' })
      .expect(200);
    coreTeamToken = alvinLogin.body.data.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('GET /units requires authentication', async () => {
    await request(app.getHttpServer()).get('/api/v1/units').expect(401);
  });

  it('GET /units for Regular Seller filters to iBox/Bea Cukai only', async () => {
    prismaMock.phoneUnit.findMany.mockResolvedValue([iboxUnit]);
    prismaMock.phoneUnit.count.mockResolvedValue(1);

    const response = await request(app.getHttpServer())
      .get('/api/v1/units')
      .set('Authorization', `Bearer ${regularSellerToken}`)
      .expect(200);

    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0]).not.toHaveProperty('capital_cost');
    expect(response.body.data.items[0]).not.toHaveProperty('supplier_id');
    expect(response.body.data.items[0]).toHaveProperty('official_setor');
  });

  it('GET /units for Core Team includes all categories', async () => {
    prismaMock.phoneUnit.findMany.mockResolvedValue([iboxUnit, interUnit]);
    prismaMock.phoneUnit.count.mockResolvedValue(2);

    const response = await request(app.getHttpServer())
      .get('/api/v1/units')
      .set('Authorization', `Bearer ${coreTeamToken}`)
      .expect(200);

    expect(response.body.data.items).toHaveLength(2);
  });

  it('GET /units for Super Admin includes capital_cost & internal_notes', async () => {
    prismaMock.phoneUnit.findMany.mockResolvedValue([iboxUnit]);
    prismaMock.phoneUnit.count.mockResolvedValue(1);

    const response = await request(app.getHttpServer())
      .get('/api/v1/units')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    expect(response.body.data.items[0]).toHaveProperty('capital_cost');
    expect(response.body.data.items[0]).toHaveProperty('internal_notes');
  });

  it('POST /units with invalid IMEI returns 422', async () => {
    const dto = {
      series: 'iPhone 15',
      model: 'iPhone 15 Pro',
      color: 'Blue',
      storage: '128GB',
      category: 'IBOX',
      imei_1: '356938035643806',
      capital_cost: 8000000,
      official_setor: 10500000,
      posting_price: 11200000,
      minimum_price: 10200000,
    };

    const response = await request(app.getHttpServer())
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send(dto)
      .expect(422);

    expect(response.body.error.message).toContain('IMEI-1 tidak valid');
  });

  it('POST /units by Regular Seller creates unit with status PENDING', async () => {
    prismaMock.phoneUnit.findFirst.mockResolvedValue(null);
    prismaMock.phoneUnit.create.mockResolvedValue({
      ...iboxUnit,
      status: UnitStatus.PENDING,
    });

    const dto = {
      series: 'iPhone 15',
      model: 'iPhone 15 Pro',
      color: 'Blue',
      storage: '128GB',
      category: 'IBOX',
      imei_1: '356938035643809',
      capital_cost: 8000000,
      official_setor: 10500000,
      posting_price: 11200000,
      minimum_price: 10200000,
    };

    const response = await request(app.getHttpServer())
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${regularSellerToken}`)
      .send(dto)
      .expect(201);

    expect(response.body.data.status).toBe('PENDING');
  });

  it('POST /units by Super Admin creates unit with status AVAILABLE', async () => {
    prismaMock.phoneUnit.findFirst.mockResolvedValue(null);
    prismaMock.phoneUnit.create.mockResolvedValue(iboxUnit);

    const dto = {
      series: 'iPhone 15',
      model: 'iPhone 15 Pro Max',
      color: 'Natural Titanium',
      storage: '256GB',
      category: 'IBOX',
      imei_1: '356938035643809',
      capital_cost: 8000000,
      official_setor: 10500000,
      posting_price: 11200000,
      minimum_price: 10200000,
    };

    const response = await request(app.getHttpServer())
      .post('/api/v1/units')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send(dto)
      .expect(201);

    expect(response.body.data.status).toBe('AVAILABLE');
  });

  it('GET /units/:id by Regular Seller for Inter unit returns 403', async () => {
    prismaMock.phoneUnit.findUnique.mockResolvedValue(interUnit);

    const response = await request(app.getHttpServer())
      .get('/api/v1/units/u_test_2')
      .set('Authorization', `Bearer ${regularSellerToken}`)
      .expect(403);

    expect(response.body.error.message).toContain(
      'Seller Reguler hanya dapat mengakses unit resmi',
    );
  });

  it('GET /units/:id by Core Team for Inter unit returns 200', async () => {
    prismaMock.phoneUnit.findUnique.mockResolvedValue(interUnit);

    await request(app.getHttpServer())
      .get('/api/v1/units/u_test_2')
      .set('Authorization', `Bearer ${coreTeamToken}`)
      .expect(200);
  });

  it('DELETE /units/:id by Regular Seller returns 403', async () => {
    await request(app.getHttpServer())
      .delete('/api/v1/units/u_test_1')
      .set('Authorization', `Bearer ${regularSellerToken}`)
      .expect(403);
  });

  it('DELETE /units/:id by Super Admin returns 200', async () => {
    prismaMock.phoneUnit.findUnique.mockResolvedValue(iboxUnit);
    prismaMock.phoneUnit.update.mockResolvedValue({
      ...iboxUnit,
      is_deleted: true,
    });

    const response = await request(app.getHttpServer())
      .delete('/api/v1/units/u_test_1')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    expect(response.body.data.deleted).toBe(true);
  });
});
