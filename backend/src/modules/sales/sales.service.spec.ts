import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  PaymentMethod,
  SaleStatus,
  UnitStatus,
  UserRole,
} from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { CreateSaleDto } from './dto/sale-mutation.dto';
import { SalesQueryDto } from './dto/sales-query.dto';
import { SalesService } from './sales.service';

describe('SalesService', () => {
  let service: SalesService;
  let prisma: {
    sale: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      count: jest.Mock;
    };
    phoneUnit: {
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    cashAccount: {
      findFirst: jest.Mock;
      update: jest.Mock;
    };
    cashTransaction: {
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  const mockPrismaValue: any = {
    sale: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    phoneUnit: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    cashAccount: {
      findFirst: jest.fn(),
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

  const regularSeller: AuthUser = {
    id: 'seller-id',
    username: 'seller1',
    name: 'Seller One',
    role: UserRole.SELLER,
    sellerGroup: 'REGULAR_SELLER',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: PrismaService, useValue: mockPrismaValue },
      ],
    }).compile();

    service = module.get<SalesService>(SalesService);
    prisma = mockPrismaValue;
    jest.clearAllMocks();
  });

  describe('create', () => {
    const dto: CreateSaleDto = {
      unit_id: 'unit-123',
      actual_selling_price: 10_000_000,
      extra_cost: 0,
      payment_method: PaymentMethod.BANK,
    };

    const mockUnit = {
      id: 'unit-123',
      status: UnitStatus.AVAILABLE,
      category: 'iBox',
      capital_cost: BigInt(9_000_000),
      minimum_price: BigInt(9_500_000),
      warranty_days: 365,
      official_setor: BigInt(10_000_000),
    };

    it('seller bikin PENDING sale → unit jadi PENDING', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue(mockUnit);
      prisma.sale.create.mockResolvedValue({
        id: 'sale-1',
        status: SaleStatus.PENDING,
        unit: mockUnit,
      });

      await service.create(dto, regularSeller);

      expect(prisma.sale.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: SaleStatus.PENDING,
            seller_id: regularSeller.id,
          }),
        }),
      );
      expect(prisma.phoneUnit.update).toHaveBeenCalledWith({
        where: { id: 'unit-123' },
        data: expect.objectContaining({ status: UnitStatus.PENDING }),
      });
    });

    it('super admin bikin VERIFIED langsung → atomik unit GARANSI + kas masuk', async () => {
      const mockCashAccount = { id: 'cash-bank', balance: BigInt(5_000_000) };
      prisma.phoneUnit.findUnique.mockResolvedValue(mockUnit);
      prisma.cashAccount.findFirst.mockResolvedValue(mockCashAccount);
      prisma.sale.create.mockResolvedValue({
        id: 'sale-2',
        status: SaleStatus.VERIFIED,
        invoice: 'INV-001',
      });

      await service.create(dto, superAdmin);

      expect(prisma.sale.create).toHaveBeenCalled();
      expect(prisma.phoneUnit.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: UnitStatus.GARANSI,
            warranty_start_at: expect.any(Date),
            warranty_end_at: expect.any(Date),
          }),
        }),
      );
      expect(prisma.cashAccount.update).toHaveBeenCalled();
      expect(prisma.cashTransaction.create).toHaveBeenCalled();
    });

    it('reject harga < minimum_price (seller)', async () => {
      const lowDto: CreateSaleDto = { 
        ...dto, 
        actual_selling_price: 9_000_000 
      };
      prisma.phoneUnit.findUnique.mockResolvedValue(mockUnit);

      await expect(service.create(lowDto, regularSeller)).rejects.toThrow(
        'Harga di bawah minimum',
      );
    });

    it('reject unit status bukan AVAILABLE', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue({
        ...mockUnit,
        status: UnitStatus.SOLD,
      });

      await expect(service.create(dto, regularSeller)).rejects.toThrow(
        'Unit tidak dapat dijual',
      );
    });

    it('404 jika unit tidak ada', async () => {
      prisma.phoneUnit.findUnique.mockResolvedValue(null);

      await expect(service.create(dto, regularSeller)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('verify', () => {
    const mockPendingSale = {
      id: 'sale-pending',
      status: SaleStatus.PENDING,
      unit_id: 'unit-123',
      official_setor: BigInt(10_000_000),
      payment_method: PaymentMethod.CASH,
      invoice: 'INV-PENDING',
    };

    const mockCashAccount = { id: 'acc_cash', balance: BigInt(2_000_000) };

    it('verify PENDING → VERIFIED atomik (unit GARANSI + kas masuk)', async () => {
      prisma.sale.findUnique.mockResolvedValue(mockPendingSale);
      prisma.phoneUnit.findUnique.mockResolvedValue({ id: 'unit-123' });
      prisma.cashAccount.findFirst.mockResolvedValue(mockCashAccount);
      prisma.sale.update.mockResolvedValue({
        ...mockPendingSale,
        status: SaleStatus.VERIFIED,
      });

      await service.verify(
        'sale-pending',
        { notes: 'admin notes' },
        superAdmin,
      );

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.sale.update).toHaveBeenCalled();
      expect(prisma.phoneUnit.update).toHaveBeenCalledWith({
        where: { id: 'unit-123' },
        data: expect.objectContaining({ status: UnitStatus.GARANSI }),
      });
      expect(prisma.cashAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_cash' },
        data: { balance: { increment: BigInt(10_000_000) } },
      });
    });

    it('reject jika sale sudah VERIFIED', async () => {
      prisma.sale.findUnique.mockResolvedValue({
        ...mockPendingSale,
        status: SaleStatus.VERIFIED,
      });

      await expect(
        service.verify('sale-id', { notes: '' }, superAdmin),
      ).rejects.toThrow('Sale tidak dapat diverifikasi');
    });

    it('rollback jika cash account tidak ditemukan', async () => {
      prisma.sale.findUnique.mockResolvedValue(mockPendingSale);
      prisma.phoneUnit.findUnique.mockResolvedValue({ id: 'unit-123', warranty_days: 365 });
      prisma.cashAccount.update.mockRejectedValue(new Error('Account not found'));

      await expect(
        service.verify('sale-id', { notes: '' }, superAdmin),
      ).rejects.toThrow();
    });
  });

  describe('cancel', () => {
    const mockVerifiedSale = {
      id: 'sale-ver',
      status: SaleStatus.VERIFIED,
      unit_id: 'unit-123',
      official_setor: BigInt(10_000_000),
      payment_method: PaymentMethod.BANK,
      invoice: 'INV-VER',
    };

    it('cancel VERIFIED → reversal kas (OUT transaction)', async () => {
      jest.clearAllMocks();
      const mockCashAccount = { id: 'acc_bca', balance: BigInt(15_000_000) };
      prisma.sale.findUnique.mockResolvedValue(mockVerifiedSale);
      prisma.phoneUnit.findUnique.mockResolvedValue({ id: 'unit-123' });
      prisma.cashAccount.update.mockResolvedValue(mockCashAccount);
      prisma.sale.update.mockResolvedValue({
        ...mockVerifiedSale,
        status: SaleStatus.CANCELLED,
      });

      await service.cancel(
        'sale-ver',
        { reason: 'return gadget' },
        superAdmin,
      );

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.sale.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: SaleStatus.CANCELLED,
            notes: expect.stringContaining('CANCELLED'),
          }),
        }),
      );
      expect(prisma.phoneUnit.update).toHaveBeenCalledWith({
        where: { id: 'unit-123' },
        data: expect.objectContaining({
          status: UnitStatus.AVAILABLE,
          sold_by: null,
          warranty_start_at: null,
        }),
      });
      expect(prisma.cashAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_bca' },
        data: { balance: { decrement: BigInt(10_000_000) } },
      });
      expect(prisma.cashTransaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ type: 'OUT' }),
        }),
      );
    });

    it('cancel PENDING → unit AVAILABLE (tanpa reversal kas)', async () => {
      const pendingSale = { ...mockVerifiedSale, status: SaleStatus.PENDING };
      prisma.sale.findUnique.mockResolvedValue(pendingSale);
      prisma.phoneUnit.findUnique.mockResolvedValue({ id: 'unit-123' });
      prisma.sale.update.mockResolvedValue({
        ...pendingSale,
        status: SaleStatus.CANCELLED,
      });

      await service.cancel('sale-id', { reason: 'batal beli' }, superAdmin);

      expect(prisma.phoneUnit.update).toHaveBeenCalled();
      expect(prisma.cashAccount.update).not.toHaveBeenCalled();
      expect(prisma.cashTransaction.create).not.toHaveBeenCalled();
    });

    it('reject jika sale sudah CANCELLED', async () => {
      prisma.sale.findUnique.mockResolvedValue({
        ...mockVerifiedSale,
        status: SaleStatus.CANCELLED,
      });

      await expect(
        service.cancel('sale-id', { reason: '' }, superAdmin),
      ).rejects.toThrow('Sale sudah dibatalkan');
    });
  });

  describe('findAll', () => {
    it('seller hanya lihat sale milik sendiri (tanpa capital_cost)', async () => {
      prisma.sale.count.mockResolvedValue(2);
      prisma.sale.findMany.mockResolvedValue([
        { id: 'sale-1', seller_id: regularSeller.id },
        { id: 'sale-2', seller_id: regularSeller.id },
      ]);

      const query = new SalesQueryDto();
      await service.findAll(query, regularSeller);

      const callArgs = prisma.sale.findMany.mock.calls[0][0];
      expect(callArgs.where.seller_id).toBe(regularSeller.id);
    });

    it('admin/super admin lihat semua sale (lengkap dengan capital_cost)', async () => {
      prisma.sale.count.mockResolvedValue(10);
      prisma.sale.findMany.mockResolvedValue([]);

      const query = new SalesQueryDto();
      await service.findAll(query, superAdmin);

      const callArgs = prisma.sale.findMany.mock.calls[0][0];
      expect(callArgs.where.seller_id).toBeUndefined();
    });
  });

  describe('findOne', () => {
    it('seller akses sale milik sendiri → OK', async () => {
      prisma.sale.findUnique.mockResolvedValue({
        id: 'sale-1',
        seller_id: regularSeller.id,
      });

      const result = await service.findOne('sale-1', regularSeller);
      expect(result.id).toBe('sale-1');
    });

    it('seller akses sale orang lain → 403', async () => {
      prisma.sale.findUnique.mockResolvedValue({
        id: 'sale-other',
        seller_id: 'other-seller-id',
      });

      await expect(service.findOne('sale-other', regularSeller)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('admin akses sale siapa saja → OK', async () => {
      prisma.sale.findUnique.mockResolvedValue({
        id: 'sale-any',
        seller_id: 'other-id',
      });

      const result = await service.findOne('sale-any', superAdmin);
      expect(result.id).toBe('sale-any');
    });
  });
});
