import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { UnitCategory, UnitStatus, UnitVisibility, UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import type { PrismaService } from '../../database/prisma.service';
import { UnitsService } from './units.service';

describe('UnitsService', () => {
  let service: UnitsService;
  let prisma: {
    phoneUnit: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    supplier: {
      findUnique: jest.Mock;
    };
  };

  const regularSeller: AuthUser = {
    id: 'raka-id',
    username: 'raka',
    name: 'Raka',
    role: UserRole.SELLER,
    sellerGroup: 'REGULAR_SELLER',
  };

  const coreTeamSeller: AuthUser = {
    id: 'alvin-id',
    username: 'alvin',
    name: 'Alvin',
    role: UserRole.SELLER,
    sellerGroup: 'CORE_TEAM',
  };

  const admin: AuthUser = {
    id: 'admin-id',
    username: 'admin',
    name: 'Admin Monitor',
    role: UserRole.ADMIN,
    sellerGroup: null,
  };

  const superAdmin: AuthUser = {
    id: 'sa-id',
    username: 'superadmin',
    name: 'Owner',
    role: UserRole.SUPER_ADMIN,
    sellerGroup: null,
  };

  const iboxUnit = {
    id: 'u1',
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
    id: 'u2',
    category: UnitCategory.INTER,
    region_code: 'LL/A',
    sim_status: 'LOCKED' as const,
    locked_carrier: 'AT&T',
  };

  beforeEach(() => {
    prisma = {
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

    service = new UnitsService(prisma as unknown as PrismaService);
  });

  describe('RBAC enforcement', () => {
    it('Regular Seller sees only iBox/Bea Cukai + visibility=Tampil ke Seller', async () => {
      prisma.phoneUnit.findMany.mockResolvedValue([iboxUnit]);
      prisma.phoneUnit.count.mockResolvedValue(1);

      await service.findAll({ page: 1, limit: 20, skip: 0 }, regularSeller);

      const whereClause = prisma.phoneUnit.findMany.mock.calls[0][0].where;
      expect(whereClause.visibility).toBe(UnitVisibility.TAMPIL_KE_SELLER);
      expect(whereClause.category).toEqual({ in: [UnitCategory.IBOX, UnitCategory.BEA_CUKAI] });
      expect(whereClause.is_deleted).toBe(false);
    });

    it('Core Team sees all 4 categories + visibility=Tampil ke Seller', async () => {
      prisma.phoneUnit.findMany.mockResolvedValue([iboxUnit, interUnit]);
      prisma.phoneUnit.count.mockResolvedValue(2);

      await service.findAll({ page: 1, limit: 20, skip: 0 }, coreTeamSeller);

      const whereClause = prisma.phoneUnit.findMany.mock.calls[0][0].where;
      expect(whereClause.visibility).toBe(UnitVisibility.TAMPIL_KE_SELLER);
      expect(whereClause.category).toBeUndefined();
    });

    it('Admin sees all units including capital_cost & internal_notes', async () => {
      prisma.phoneUnit.findMany.mockResolvedValue([iboxUnit]);
      prisma.phoneUnit.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 20, skip: 0 }, admin);

      expect(result.items[0]).toHaveProperty('capital_cost');
      expect(result.items[0]).toHaveProperty('internal_notes');
    });

    it('Seller response excludes capital_cost, supplier_id, internal_notes', async () => {
      prisma.phoneUnit.findMany.mockResolvedValue([iboxUnit]);
      prisma.phoneUnit.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 20, skip: 0 }, regularSeller);

      expect(result.items[0]).not.toHaveProperty('capital_cost');
      expect(result.items[0]).not.toHaveProperty('supplier_id');
      expect(result.items[0]).not.toHaveProperty('internal_notes');
      expect(result.items[0]).toHaveProperty('official_setor');
    });

    it('Regular Seller cannot access Inter unit via findOne', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue(interUnit);

      await expect(service.findOne('u2', regularSeller)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('Core Team can access Inter unit', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue(interUnit);

      const result = await service.findOne('u2', coreTeamSeller);
      expect(result.id).toBe('u2');
    });
  });

  describe('IMEI validation', () => {
    it('rejects invalid IMEI (Luhn check fails)', async () => {
      const dto = {
        series: 'iPhone 15',
        model: 'iPhone 15 Pro',
        color: 'Blue',
        storage: '128GB',
        category: UnitCategory.IBOX,
        imei_1: '356938035643806',
        capital_cost: 8000000,
        official_setor: 10500000,
        posting_price: 11200000,
        minimum_price: 10200000,
      };

      await expect(service.create(dto, superAdmin)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('accepts valid IMEI and creates unit', async () => {
      prisma.phoneUnit.findFirst.mockResolvedValue(null);
      prisma.phoneUnit.create.mockResolvedValue(iboxUnit);

      const dto = {
        series: 'iPhone 15',
        model: 'iPhone 15 Pro Max',
        color: 'Natural Titanium',
        storage: '256GB',
        category: UnitCategory.IBOX,
        imei_1: '356938035643809',
        capital_cost: 8000000,
        official_setor: 10500000,
        posting_price: 11200000,
        minimum_price: 10200000,
      };

      const result = await service.create(dto, superAdmin);
      expect(result.id).toBe('u1');
    });

    it('rejects duplicate IMEI', async () => {
      prisma.phoneUnit.findFirst.mockResolvedValue(iboxUnit);

      const dto = {
        series: 'iPhone 15',
        model: 'iPhone 15 Pro',
        color: 'Blue',
        storage: '128GB',
        category: UnitCategory.IBOX,
        imei_1: '356938035643809',
        capital_cost: 8000000,
        official_setor: 10500000,
        posting_price: 11200000,
        minimum_price: 10200000,
      };

      await expect(service.create(dto, superAdmin)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('Status & visibility', () => {
    it('Seller creates unit with status PENDING', async () => {
      prisma.phoneUnit.findFirst.mockResolvedValue(null);
      prisma.phoneUnit.create.mockResolvedValue({
        ...iboxUnit,
        status: UnitStatus.PENDING,
      });

      const dto = {
        series: 'iPhone 15',
        model: 'iPhone 15 Pro',
        color: 'Blue',
        storage: '128GB',
        category: UnitCategory.IBOX,
        imei_1: '356938035643809',
        capital_cost: 8000000,
        official_setor: 10500000,
        posting_price: 11200000,
        minimum_price: 10200000,
      };

      await service.create(dto, regularSeller);

      expect(prisma.phoneUnit.create.mock.calls[0][0].data.status).toBe(
        UnitStatus.PENDING,
      );
    });

    it('Super Admin creates unit with status AVAILABLE', async () => {
      prisma.phoneUnit.findFirst.mockResolvedValue(null);
      prisma.phoneUnit.create.mockResolvedValue(iboxUnit);

      const dto = {
        series: 'iPhone 15',
        model: 'iPhone 15 Pro Max',
        color: 'Natural Titanium',
        storage: '256GB',
        category: UnitCategory.IBOX,
        imei_1: '356938035643809',
        capital_cost: 8000000,
        official_setor: 10500000,
        posting_price: 11200000,
        minimum_price: 10200000,
      };

      await service.create(dto, superAdmin);

      expect(prisma.phoneUnit.create.mock.calls[0][0].data.status).toBe(
        UnitStatus.AVAILABLE,
      );
    });

    it('Admin cannot create unit (read-only)', async () => {
      const dto = {
        series: 'iPhone 15',
        model: 'iPhone 15 Pro',
        color: 'Blue',
        storage: '128GB',
        category: UnitCategory.IBOX,
        imei_1: '356938035643809',
        capital_cost: 8000000,
        official_setor: 10500000,
        posting_price: 11200000,
        minimum_price: 10200000,
      };

      await expect(service.create(dto, admin)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('Soft delete & restore', () => {
    it('Super Admin can soft-delete unit', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue(iboxUnit);
      prisma.phoneUnit.update.mockResolvedValue({ ...iboxUnit, is_deleted: true });

      const result = await service.softDelete('u1', superAdmin);
      expect(result.deleted).toBe(true);
    });

    it('Seller cannot soft-delete unit', async () => {
      await expect(service.softDelete('u1', regularSeller)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('Super Admin can restore deleted unit', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue({
        ...iboxUnit,
        is_deleted: true,
      });
      prisma.phoneUnit.update.mockResolvedValue(iboxUnit);

      const result = await service.restore('u1', superAdmin);
      expect(result.id).toBe('u1');
    });
  });
});
