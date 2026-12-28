import { ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PurchaseStatus, UserRole, PaymentMethod } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto, PayPurchaseDto } from './dto/purchase.dto';

describe('PurchasesService', () => {
  let service: PurchasesService;
  let prisma: {
    purchase: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    supplier: {
      findUnique: jest.Mock;
    };
    phoneUnit: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    cashAccount: {
      update: jest.Mock;
    };
    cashTransaction: {
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  const mockPrismaValue: any = {
    purchase: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    supplier: {
      findUnique: jest.fn(),
    },
    phoneUnit: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    cashAccount: {
      update: jest.fn(),
    },
    cashTransaction: {
      create: jest.fn(),
    },
  };
  mockPrismaValue.$transaction = jest.fn((cb: any) => cb(mockPrismaValue));

  const superAdmin: AuthUser = {
    id: 'admin-id',
    username: 'superadmin',
    name: 'Super Admin',
    role: UserRole.SUPER_ADMIN,
    sellerGroup: null,
  };

  const admin: AuthUser = {
    id: 'admin-ro-id',
    username: 'admin',
    name: 'Admin Monitor',
    role: UserRole.ADMIN,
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
        PurchasesService,
        { provide: PrismaService, useValue: mockPrismaValue },
      ],
    }).compile();

    service = module.get<PurchasesService>(PurchasesService);
    prisma = mockPrismaValue;
    jest.clearAllMocks();
  });

  describe('create', () => {
    const dto: CreatePurchaseDto = {
      supplier_id: 'sup_ibox',
      date: '2026-12-28',
      note: 'Batch Desember',
    };

    it('super admin create purchase → OK', async () => {
      prisma.supplier.findUnique.mockResolvedValue({
        id: 'sup_ibox',
        name: 'iBox Indonesia',
      });
      prisma.purchase.count.mockResolvedValue(5);
      prisma.purchase.create.mockResolvedValue({
        id: 'pur-1',
        code: 'PUR-2026-0006',
        date: new Date('2026-12-28'),
        supplier_id: 'sup_ibox',
        supplier_name: 'iBox Indonesia',
        unit_count: 0,
        total_cost: BigInt(0),
        payable: BigInt(0),
        status: PurchaseStatus.ORDERED,
        note: 'Batch Desember',
        created_at: new Date(),
        updated_at: new Date(),
      });

      const result = await service.create(dto, superAdmin);

      expect(result.code).toBe('PUR-2026-0006');
      expect(result.status).toBe(PurchaseStatus.ORDERED);
      expect(result.unit_count).toBe(0);
    });

    it('404 jika supplier tidak ada', async () => {
      prisma.supplier.findUnique.mockResolvedValue(null);

      await expect(service.create(dto, superAdmin)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('seller create purchase → 403', async () => {
      await expect(service.create(dto, seller)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('findAll', () => {
    it('admin list purchases → OK', async () => {
      prisma.purchase.count.mockResolvedValue(3);
      prisma.purchase.findMany.mockResolvedValue([
        {
          id: 'pur-1',
          code: 'PUR-2026-0001',
          date: new Date(),
          supplier_id: 'sup_ibox',
          supplier_name: 'iBox',
          unit_count: 5,
          total_cost: BigInt(50_000_000),
          payable: BigInt(50_000_000),
          status: PurchaseStatus.ORDERED,
          note: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ]);

      const query = { page: 1, limit: 20, skip: 0 };
      const result = await service.findAll(query, admin);

      expect(result.items).toHaveLength(1);
      expect(result.meta.total).toBe(3);
    });

    it('seller list purchases → 403', async () => {
      const query = { page: 1, limit: 20, skip: 0 };
      await expect(service.findAll(query, seller)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('addUnit', () => {
    it('super admin add unit → recalculate total_cost & unit_count', async () => {
      prisma.purchase.findUnique
        .mockResolvedValueOnce({
          id: 'pur-1',
          code: 'PUR-2026-0001',
          status: PurchaseStatus.ORDERED,
        })
        .mockResolvedValueOnce({
          id: 'pur-1',
          code: 'PUR-2026-0001',
          date: new Date(),
          supplier_id: 'sup_ibox',
          supplier_name: 'iBox',
          unit_count: 2,
          total_cost: BigInt(22_000_000),
          payable: BigInt(22_000_000),
          status: PurchaseStatus.ORDERED,
          note: null,
          created_at: new Date(),
          updated_at: new Date(),
          units: [
            { id: 'unit-1', series: 'iPhone 15', model: 'Pro', color: 'Blue', storage: '256GB', imei_1: '123', capital_cost: BigInt(10_000_000), status: 'AVAILABLE' },
            { id: 'unit-2', series: 'iPhone 15', model: 'Pro Max', color: 'Black', storage: '512GB', imei_1: '456', capital_cost: BigInt(12_000_000), status: 'AVAILABLE' },
          ],
        });
      
      prisma.phoneUnit.findUnique.mockResolvedValue({
        id: 'unit-1',
        batch_id: null,
        capital_cost: BigInt(10_000_000),
      });
      prisma.phoneUnit.findMany.mockResolvedValue([
        { id: 'unit-1', capital_cost: BigInt(10_000_000) },
        { id: 'unit-2', capital_cost: BigInt(12_000_000) },
      ]);

      await service.addUnit('pur-1', { unit_id: 'unit-1' }, superAdmin);

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.phoneUnit.update).toHaveBeenCalledWith({
        where: { id: 'unit-1' },
        data: { batch_id: 'pur-1' },
      });
      expect(prisma.purchase.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            unit_count: 2,
            total_cost: BigInt(22_000_000),
          }),
        }),
      );
    });

    it('reject jika unit sudah punya batch_id', async () => {
      prisma.purchase.findUnique.mockResolvedValue({
        id: 'pur-1',
        status: PurchaseStatus.ORDERED,
      });
      prisma.phoneUnit.findUnique.mockResolvedValue({
        id: 'unit-1',
        batch_id: 'pur-other',
      });

      await expect(
        service.addUnit('pur-1', { unit_id: 'unit-1' }, superAdmin),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });

  describe('markReceived', () => {
    it('super admin mark ORDERED → RECEIVED', async () => {
      prisma.purchase.findUnique.mockResolvedValue({
        id: 'pur-1',
        code: 'PUR-2026-0001',
        status: PurchaseStatus.ORDERED,
      });
      prisma.purchase.update.mockResolvedValue({
        id: 'pur-1',
        code: 'PUR-2026-0001',
        date: new Date(),
        supplier_id: 'sup_ibox',
        supplier_name: 'iBox',
        unit_count: 0,
        total_cost: BigInt(0),
        payable: BigInt(0),
        status: PurchaseStatus.RECEIVED,
        note: null,
        created_at: new Date(),
        updated_at: new Date(),
      });

      await service.markReceived('pur-1', superAdmin);

      expect(prisma.purchase.update).toHaveBeenCalledWith({
        where: { id: 'pur-1' },
        data: { status: PurchaseStatus.RECEIVED },
      });
    });

    it('reject jika status bukan ORDERED', async () => {
      prisma.purchase.findUnique.mockResolvedValue({
        id: 'pur-1',
        status: PurchaseStatus.RECEIVED,
      });

      await expect(service.markReceived('pur-1', superAdmin)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });

  describe('markPaid', () => {
    const dto: PayPurchaseDto = {
      payment_method: PaymentMethod.BANK,
      amount: 50_000_000,
      note: 'Lunas',
    };

    it('super admin bayar full → status RECEIVED, payable = 0', async () => {
      prisma.purchase.findUnique
        .mockResolvedValueOnce({
          id: 'pur-1',
          code: 'PUR-2026-0001',
          total_cost: BigInt(50_000_000),
          payable: BigInt(50_000_000),
          status: PurchaseStatus.ORDERED,
        })
        .mockResolvedValueOnce({
          id: 'pur-1',
          code: 'PUR-2026-0001',
          date: new Date(),
          supplier_id: 'sup_ibox',
          supplier_name: 'iBox',
          unit_count: 1,
          total_cost: BigInt(50_000_000),
          payable: BigInt(0),
          status: PurchaseStatus.RECEIVED,
          note: null,
          created_at: new Date(),
          updated_at: new Date(),
          units: [],
        });

      await service.markPaid('pur-1', dto, superAdmin);

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.purchase.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            payable: BigInt(0),
            status: PurchaseStatus.RECEIVED,
          }),
        }),
      );
      expect(prisma.cashAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_bca' },
        data: { balance: { decrement: BigInt(50_000_000) } },
      });
      expect(prisma.cashTransaction.create).toHaveBeenCalled();
    });

    it('super admin bayar partial → status PARTIAL', async () => {
      prisma.purchase.findUnique
        .mockResolvedValueOnce({
          id: 'pur-1',
          code: 'PUR-2026-0001',
          total_cost: BigInt(100_000_000),
          payable: BigInt(100_000_000),
          status: PurchaseStatus.ORDERED,
        })
        .mockResolvedValueOnce({
          id: 'pur-1',
          code: 'PUR-2026-0001',
          date: new Date(),
          supplier_id: 'sup_ibox',
          supplier_name: 'iBox',
          unit_count: 1,
          total_cost: BigInt(100_000_000),
          payable: BigInt(70_000_000),
          status: PurchaseStatus.PARTIAL,
          note: null,
          created_at: new Date(),
          updated_at: new Date(),
          units: [],
        });

      await service.markPaid('pur-1', { ...dto, amount: 30_000_000 }, superAdmin);

      expect(prisma.purchase.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            payable: BigInt(70_000_000),
            status: PurchaseStatus.PARTIAL,
          }),
        }),
      );
    });
  });

  describe('delete', () => {
    it('super admin delete purchase tanpa unit → OK', async () => {
      prisma.purchase.findUnique.mockResolvedValue({
        id: 'pur-1',
        units: [],
      });

      await service.delete('pur-1', superAdmin);

      expect(prisma.purchase.delete).toHaveBeenCalledWith({
        where: { id: 'pur-1' },
      });
    });

    it('reject jika masih ada unit terkait', async () => {
      prisma.purchase.findUnique.mockResolvedValue({
        id: 'pur-1',
        units: [{ id: 'unit-1' }],
      });

      await expect(service.delete('pur-1', superAdmin)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });
});
