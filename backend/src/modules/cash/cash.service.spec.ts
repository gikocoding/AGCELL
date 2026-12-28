import { ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CashAccountType, CashTransactionType, UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { CashService } from './cash.service';
import { CreateCashAccountDto } from './dto/cash-account.dto';
import { CreateCashTransactionDto } from './dto/cash-transaction.dto';

describe('CashService', () => {
  let service: CashService;
  let prisma: {
    cashAccount: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    cashTransaction: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      count: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  const mockPrismaValue: any = {
    cashAccount: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    cashTransaction: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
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
        CashService,
        { provide: PrismaService, useValue: mockPrismaValue },
      ],
    }).compile();

    service = module.get<CashService>(CashService);
    prisma = mockPrismaValue;
    jest.clearAllMocks();
  });

  describe('getDashboard', () => {
    it('admin/super admin akses dashboard → OK', async () => {
      prisma.cashAccount.findMany.mockResolvedValue([
        { id: 'acc_cash', name: 'Kas', type: 'CASH', balance: BigInt(5_000_000) },
        { id: 'acc_bca', name: 'BCA', type: 'BANK', balance: BigInt(10_000_000) },
      ]);
      prisma.cashTransaction.findMany.mockResolvedValue([
        {
          id: 'tx1',
          date: new Date('2026-12-28'),
          type: 'IN',
          category: 'Setoran',
          amount: BigInt(1_000_000),
          note: 'Test',
          account: { name: 'Kas' },
        },
      ]);

      const result = await service.getDashboard({}, superAdmin);

      expect(result.accounts).toHaveLength(2);
      expect(result.total_balance).toBe('15000000');
      expect(result.recent_transactions).toHaveLength(1);
    });

    it('seller akses dashboard → 403', async () => {
      await expect(service.getDashboard({}, seller)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('listAccounts', () => {
    it('admin/super admin list accounts → OK', async () => {
      prisma.cashAccount.findMany.mockResolvedValue([
        { id: 'acc_cash', name: 'Kas', type: 'CASH', balance: BigInt(5_000_000), created_at: new Date(), updated_at: new Date() },
      ]);

      const result = await service.listAccounts(admin);

      expect(result).toHaveLength(1);
      expect(result[0].balance).toBe('5000000');
    });

    it('seller list accounts → 403', async () => {
      await expect(service.listAccounts(seller)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('createAccount', () => {
    const dto: CreateCashAccountDto = {
      name: 'Mandiri',
      type: CashAccountType.BANK,
      initial_balance: 10_000_000,
    };

    it('super admin create account dengan initial balance → account + transaction', async () => {
      prisma.cashAccount.create.mockResolvedValue({
        id: 'acc_mandiri',
        name: 'Mandiri',
        type: 'BANK',
        balance: BigInt(10_000_000),
        created_at: new Date(),
        updated_at: new Date(),
      });

      await service.createAccount(dto, superAdmin);

      expect(prisma.cashAccount.create).toHaveBeenCalled();
      expect(prisma.cashTransaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            type: 'IN',
            category: 'Saldo Awal',
            amount: BigInt(10_000_000),
          }),
        }),
      );
    });

    it('admin create account → 403', async () => {
      await expect(service.createAccount(dto, admin)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('updateAccount', () => {
    it('super admin update account name → OK', async () => {
      prisma.cashAccount.findUnique.mockResolvedValue({
        id: 'acc_cash',
        name: 'Kas',
        type: 'CASH',
        balance: BigInt(5_000_000),
        created_at: new Date(),
        updated_at: new Date(),
      });
      prisma.cashAccount.update.mockResolvedValue({
        id: 'acc_cash',
        name: 'Kas Besar',
        type: 'CASH',
        balance: BigInt(5_000_000),
        created_at: new Date(),
        updated_at: new Date(),
      });

      const result = await service.updateAccount('acc_cash', { name: 'Kas Besar' }, superAdmin);

      expect(result.name).toBe('Kas Besar');
    });

    it('404 jika account tidak ada', async () => {
      prisma.cashAccount.findUnique.mockResolvedValue(null);

      await expect(
        service.updateAccount('acc_xxx', { name: 'Test' }, superAdmin),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteAccount', () => {
    it('super admin delete account dengan balance 0 → OK', async () => {
      prisma.cashAccount.findUnique.mockResolvedValue({
        id: 'acc_cash',
        name: 'Kas',
        type: 'CASH',
        balance: BigInt(0),
      });

      await service.deleteAccount('acc_cash', superAdmin);

      expect(prisma.cashAccount.delete).toHaveBeenCalledWith({
        where: { id: 'acc_cash' },
      });
    });

    it('reject jika balance tidak 0', async () => {
      prisma.cashAccount.findUnique.mockResolvedValue({
        id: 'acc_cash',
        name: 'Kas',
        type: 'CASH',
        balance: BigInt(5_000_000),
      });

      await expect(
        service.deleteAccount('acc_cash', superAdmin),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });

  describe('createTransaction', () => {
    const dto: CreateCashTransactionDto = {
      date: '2026-12-28',
      type: CashTransactionType.IN,
      category: 'Setoran Modal',
      account_id: 'acc_cash',
      amount: 5_000_000,
      note: 'Test setoran',
    };

    it('super admin create transaction IN → balance bertambah', async () => {
      prisma.cashAccount.findUnique.mockResolvedValue({
        id: 'acc_cash',
        name: 'Kas',
        balance: BigInt(10_000_000),
      });
      prisma.cashTransaction.create.mockResolvedValue({
        id: 'tx1',
        date: new Date('2026-12-28'),
        type: 'IN',
        category: 'Setoran Modal',
        account_id: 'acc_cash',
        amount: BigInt(5_000_000),
        note: 'Test setoran',
        reference_type: null,
        reference_id: null,
        created_at: new Date(),
      });

      await service.createTransaction(dto, superAdmin);

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.cashAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_cash' },
        data: { balance: { increment: BigInt(5_000_000) } },
      });
    });

    it('super admin create transaction OUT → balance berkurang', async () => {
      const outDto = { ...dto, type: CashTransactionType.OUT };
      prisma.cashAccount.findUnique.mockResolvedValue({
        id: 'acc_cash',
        name: 'Kas',
        balance: BigInt(10_000_000),
      });
      prisma.cashTransaction.create.mockResolvedValue({
        id: 'tx2',
        type: 'OUT',
        amount: BigInt(5_000_000),
        created_at: new Date(),
      });

      await service.createTransaction(outDto, superAdmin);

      expect(prisma.cashAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_cash' },
        data: { balance: { decrement: BigInt(5_000_000) } },
      });
    });

    it('404 jika account tidak ada', async () => {
      prisma.cashAccount.findUnique.mockResolvedValue(null);

      await expect(
        service.createTransaction(dto, superAdmin),
      ).rejects.toThrow(NotFoundException);
    });

    it('admin create transaction → 403', async () => {
      await expect(service.createTransaction(dto, admin)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('listTransactions', () => {
    it('admin list transactions dengan filter → OK', async () => {
      prisma.cashTransaction.count.mockResolvedValue(5);
      prisma.cashTransaction.findMany.mockResolvedValue([
        {
          id: 'tx1',
          date: new Date(),
          type: 'IN',
          category: 'Setoran',
          account_id: 'acc_cash',
          amount: BigInt(1_000_000),
          note: null,
          reference_type: null,
          reference_id: null,
          created_at: new Date(),
          account: { name: 'Kas', type: 'CASH' },
        },
      ]);

      const query = { page: 1, limit: 20, skip: 0 };
      const result = await service.listTransactions(query, admin);

      expect(result.items).toHaveLength(1);
      expect(result.meta.total).toBe(5);
    });

    it('seller list transactions → 403', async () => {
      const query = { page: 1, limit: 20, skip: 0 };
      await expect(
        service.listTransactions(query, seller),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
