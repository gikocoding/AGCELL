import { ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PriceApprovalStatus, UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { PriceApprovalsService } from './price-approvals.service';
import { CreatePriceApprovalDto } from './dto/price-approval.dto';

describe('PriceApprovalsService', () => {
  let service: PriceApprovalsService;
  let prisma: {
    priceApproval: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    phoneUnit: {
      findUnique: jest.Mock;
    };
  };

  const mockPrismaValue: any = {
    priceApproval: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    phoneUnit: {
      findUnique: jest.fn(),
    },
  };

  const superAdmin: AuthUser = {
    id: 'admin-id',
    username: 'superadmin',
    name: 'Super Admin',
    role: UserRole.SUPER_ADMIN,
    sellerGroup: null,
  };

  const seller: AuthUser = {
    id: 'seller-id',
    username: 'seller1',
    name: 'Seller One',
    role: UserRole.SELLER,
    sellerGroup: 'REGULAR_SELLER',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PriceApprovalsService,
        { provide: PrismaService, useValue: mockPrismaValue },
      ],
    }).compile();

    service = module.get<PriceApprovalsService>(PriceApprovalsService);
    prisma = mockPrismaValue;
    jest.clearAllMocks();
  });

  describe('create', () => {
    const dto: CreatePriceApprovalDto = {
      unit_id: 'unit-123',
      requested_price: 9_000_000,
      note: 'Customer nego keras',
    };

    it('seller create price approval → OK', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue({
        id: 'unit-123',
        model: 'iPhone 15 Pro Max',
        minimum_price: BigInt(9_500_000),
        status: 'AVAILABLE',
        is_deleted: false,
      });
      prisma.priceApproval.findFirst.mockResolvedValue(null);
      prisma.priceApproval.create.mockResolvedValue({
        id: 'appr-1',
        unit_id: 'unit-123',
        seller_id: seller.id,
        requested_price: BigInt(9_000_000),
        status: PriceApprovalStatus.PENDING,
        note: 'Customer nego keras',
        resolution_note: null,
        resolved_by: null,
        resolved_at: null,
        created_at: new Date(),
        unit: {
          model: 'iPhone 15 Pro Max',
          minimum_price: BigInt(9_500_000),
        },
        seller: {
          name: 'Seller One',
        },
      });

      const result = await service.create(dto, seller);

      expect(result.status).toBe(PriceApprovalStatus.PENDING);
      expect(result.requested_price).toBe('9000000');
    });

    it('reject jika requested_price >= minimum_price', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue({
        id: 'unit-123',
        minimum_price: BigInt(9_500_000),
        status: 'AVAILABLE',
        is_deleted: false,
      });

      await expect(
        service.create({ ...dto, requested_price: 10_000_000 }, seller),
      ).rejects.toThrow('Tidak perlu approval');
    });

    it('reject jika unit tidak AVAILABLE', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue({
        id: 'unit-123',
        minimum_price: BigInt(9_500_000),
        status: 'SOLD',
        is_deleted: false,
      });

      await expect(service.create(dto, seller)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('reject jika unit sudah punya pending approval', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue({
        id: 'unit-123',
        minimum_price: BigInt(9_500_000),
        status: 'AVAILABLE',
        is_deleted: false,
      });
      prisma.priceApproval.findFirst.mockResolvedValue({
        id: 'appr-existing',
        status: PriceApprovalStatus.PENDING,
      });

      await expect(service.create(dto, seller)).rejects.toThrow(
        'sudah punya pending',
      );
    });

    it('non-seller create approval → 403', async () => {
      await expect(service.create(dto, superAdmin)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('findAll', () => {
    it('seller list approvals → hanya milik sendiri', async () => {
      prisma.priceApproval.count.mockResolvedValue(2);
      prisma.priceApproval.findMany.mockResolvedValue([
        {
          id: 'appr-1',
          unit_id: 'unit-1',
          seller_id: seller.id,
          requested_price: BigInt(9_000_000),
          status: PriceApprovalStatus.PENDING,
          note: null,
          resolution_note: null,
          resolved_by: null,
          resolved_at: null,
          created_at: new Date(),
          unit: { model: 'iPhone 15', minimum_price: BigInt(9_500_000) },
          seller: { name: 'Seller One' },
          resolver: null,
        },
      ]);

      const query = { page: 1, limit: 20, skip: 0 };
      const result = await service.findAll(query, seller);

      expect(result.items).toHaveLength(1);
      expect(result.meta.total).toBe(2);
    });
  });

  describe('approve', () => {
    it('super admin approve PENDING approval → APPROVED', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        status: PriceApprovalStatus.PENDING,
      });
      prisma.priceApproval.update.mockResolvedValue({
        id: 'appr-1',
        unit_id: 'unit-1',
        seller_id: seller.id,
        requested_price: BigInt(9_000_000),
        status: PriceApprovalStatus.APPROVED,
        note: null,
        resolution_note: 'OK',
        resolved_by: superAdmin.id,
        resolved_at: new Date(),
        created_at: new Date(),
        unit: { model: 'iPhone 15', minimum_price: BigInt(9_500_000) },
        seller: { name: 'Seller One' },
        resolver: { name: 'Super Admin' },
      });

      const result = await service.approve('appr-1', { resolution_note: 'OK' }, superAdmin);

      expect(result.status).toBe(PriceApprovalStatus.APPROVED);
      expect(result.resolved_by).toBe(superAdmin.id);
    });

    it('reject jika status bukan PENDING', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        status: PriceApprovalStatus.APPROVED,
      });

      await expect(
        service.approve('appr-1', {}, superAdmin),
      ).rejects.toThrow('sudah APPROVED');
    });

    it('non-super-admin approve → 403', async () => {
      await expect(service.approve('appr-1', {}, seller)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('reject', () => {
    it('super admin reject PENDING approval → REJECTED', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        status: PriceApprovalStatus.PENDING,
      });
      prisma.priceApproval.update.mockResolvedValue({
        id: 'appr-1',
        unit_id: 'unit-1',
        seller_id: seller.id,
        requested_price: BigInt(9_000_000),
        status: PriceApprovalStatus.REJECTED,
        note: null,
        resolution_note: 'Harga terlalu rendah',
        resolved_by: superAdmin.id,
        resolved_at: new Date(),
        created_at: new Date(),
        unit: { model: 'iPhone 15', minimum_price: BigInt(9_500_000) },
        seller: { name: 'Seller One' },
        resolver: { name: 'Super Admin' },
      });

      const result = await service.reject(
        'appr-1',
        { resolution_note: 'Harga terlalu rendah' },
        superAdmin,
      );

      expect(result.status).toBe(PriceApprovalStatus.REJECTED);
    });
  });

  describe('cancel', () => {
    it('seller cancel pending approval milik sendiri → delete', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        seller_id: seller.id,
        status: PriceApprovalStatus.PENDING,
      });

      await service.cancel('appr-1', seller);

      expect(prisma.priceApproval.delete).toHaveBeenCalledWith({
        where: { id: 'appr-1' },
      });
    });

    it('seller cancel approval orang lain → 403', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        seller_id: 'other-seller-id',
        status: PriceApprovalStatus.PENDING,
      });

      await expect(service.cancel('appr-1', seller)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('reject cancel jika status bukan PENDING', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        seller_id: seller.id,
        status: PriceApprovalStatus.APPROVED,
      });

      await expect(service.cancel('appr-1', seller)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });

  describe('findOne', () => {
    it('seller akses approval milik sendiri → OK', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        unit_id: 'unit-1',
        seller_id: seller.id,
        requested_price: BigInt(9_000_000),
        status: PriceApprovalStatus.PENDING,
        note: null,
        resolution_note: null,
        resolved_by: null,
        resolved_at: null,
        created_at: new Date(),
        unit: { model: 'iPhone 15', minimum_price: BigInt(9_500_000) },
        seller: { name: 'Seller One' },
        resolver: null,
      });

      const result = await service.findOne('appr-1', seller);

      expect(result.id).toBe('appr-1');
    });

    it('seller akses approval orang lain → 403', async () => {
      prisma.priceApproval.findUnique.mockResolvedValue({
        id: 'appr-1',
        seller_id: 'other-seller-id',
      });

      await expect(service.findOne('appr-1', seller)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
