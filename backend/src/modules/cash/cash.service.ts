import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { CashAccount } from '@prisma/client';
import { UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { paginated } from '../../common/dto/pagination-query.dto';
import {
  CreateCashAccountDto,
  UpdateCashAccountDto,
} from './dto/cash-account.dto';
import {
  CreateCashTransactionDto,
  CashTransactionQueryDto,
} from './dto/cash-transaction.dto';
import { CashDashboardQueryDto } from './dto/cash-dashboard.dto';

@Injectable()
export class CashService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(query: CashDashboardQueryDto, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException('Seller tidak memiliki akses ke cash dashboard.');
    }

    const accounts = await this.prisma.cashAccount.findMany({
      orderBy: { name: 'asc' },
    });

    const recentTransactions = await this.prisma.cashTransaction.findMany({
      take: query.recent_limit ?? 10,
      orderBy: [{ date: 'desc' }, { created_at: 'desc' }],
      include: {
        account: {
          select: { name: true },
        },
      },
    });

    const totalBalance = accounts.reduce(
      (sum, acc) => sum + BigInt(acc.balance),
      BigInt(0),
    );

    return {
      accounts: accounts.map((acc) => ({
        id: acc.id,
        name: acc.name,
        type: acc.type,
        balance: acc.balance.toString(),
      })),
      total_balance: totalBalance.toString(),
      recent_transactions: recentTransactions.map((tx) => ({
        id: tx.id,
        date: tx.date,
        type: tx.type,
        category: tx.category,
        account_name: tx.account.name,
        amount: tx.amount.toString(),
        note: tx.note,
      })),
    };
  }

  async listAccounts(user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException('Seller tidak memiliki akses ke cash accounts.');
    }

    const accounts = await this.prisma.cashAccount.findMany({
      orderBy: { name: 'asc' },
    });

    return accounts.map((acc) => this.toAccountResponse(acc));
  }

  async getAccount(id: string, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException('Seller tidak memiliki akses ke cash accounts.');
    }

    const account = await this.prisma.cashAccount.findUnique({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException('Cash account tidak ditemukan.');
    }

    return this.toAccountResponse(account);
  }

  async createAccount(dto: CreateCashAccountDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat membuat cash account.');
    }

    const account = await this.prisma.cashAccount.create({
      data: {
        name: dto.name,
        type: dto.type,
        balance: BigInt(dto.initial_balance ?? 0),
      },
    });

    if (dto.initial_balance && dto.initial_balance > 0) {
      await this.prisma.cashTransaction.create({
        data: {
          date: new Date(),
          type: 'IN',
          category: 'Saldo Awal',
          account_id: account.id,
          amount: BigInt(dto.initial_balance),
          note: `Saldo awal ${account.name}`,
          reference_type: null,
          reference_id: null,
        },
      });
    }

    return this.toAccountResponse(account);
  }

  async updateAccount(id: string, dto: UpdateCashAccountDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat update cash account.');
    }

    const existing = await this.prisma.cashAccount.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Cash account tidak ditemukan.');
    }

    const updated = await this.prisma.cashAccount.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
      },
    });

    return this.toAccountResponse(updated);
  }

  async deleteAccount(id: string, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat delete cash account.');
    }

    if (id === "acc_bca" || id === "acc_cash") {
      throw new UnprocessableEntityException(
        "Rekening utama tidak boleh dihapus.",
      );
    }

    const account = await this.prisma.cashAccount.findUnique({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException('Cash account tidak ditemukan.');
    }

    if (account.balance !== BigInt(0)) {
      throw new UnprocessableEntityException(
        `Tidak dapat menghapus account dengan balance ${account.balance.toString()}. Balance harus 0.`,
      );
    }

    await this.prisma.cashAccount.delete({ where: { id } });

    return { message: 'Cash account berhasil dihapus.' };
  }

  async listTransactions(query: CashTransactionQueryDto, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException('Seller tidak memiliki akses ke cash transactions.');
    }

    const where: any = {};

    if (query.account_id) {
      where.account_id = query.account_id;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.start_date || query.end_date) {
      where.date = {};
      if (query.start_date) {
        where.date.gte = new Date(query.start_date);
      }
      if (query.end_date) {
        where.date.lte = new Date(query.end_date);
      }
    }

    if (query.search) {
      where.OR = [
        { category: { contains: query.search, mode: 'insensitive' } },
        { note: { contains: query.search, mode: 'insensitive' } },
        { reference_type: { contains: query.search, mode: 'insensitive' } },
        { reference_id: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [transactions, total] = await Promise.all([
      this.prisma.cashTransaction.findMany({
        where,
        skip: query.skip,
        take: query.limit,
        orderBy: [{ date: 'desc' }, { created_at: 'desc' }],
        include: {
          account: {
            select: { name: true, type: true },
          },
        },
      }),
      this.prisma.cashTransaction.count({ where }),
    ]);

    const mapped = transactions.map((tx) => ({
      id: tx.id,
      date: tx.date,
      type: tx.type,
      category: tx.category,
      account_id: tx.account_id,
      account_name: tx.account.name,
      account_type: tx.account.type,
      amount: tx.amount.toString(),
      note: tx.note,
      reference_type: tx.reference_type,
      reference_id: tx.reference_id,
      created_at: tx.created_at,
    }));

    return paginated(mapped, total, query);
  }

  async getTransaction(id: string, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException('Seller tidak memiliki akses ke cash transactions.');
    }

    const transaction = await this.prisma.cashTransaction.findUnique({
      where: { id },
      include: {
        account: {
          select: { name: true, type: true },
        },
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction tidak ditemukan.');
    }

    return {
      id: transaction.id,
      date: transaction.date,
      type: transaction.type,
      category: transaction.category,
      account_id: transaction.account_id,
      account_name: transaction.account.name,
      account_type: transaction.account.type,
      amount: transaction.amount.toString(),
      note: transaction.note,
      reference_type: transaction.reference_type,
      reference_id: transaction.reference_id,
      created_at: transaction.created_at,
    };
  }

  async createTransaction(dto: CreateCashTransactionDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat membuat cash transaction.');
    }

    const account = await this.prisma.cashAccount.findUnique({
      where: { id: dto.account_id },
    });

    if (!account) {
      throw new NotFoundException(`Cash account ${dto.account_id} tidak ditemukan.`);
    }

    const amount = BigInt(dto.amount);

    if (amount <= BigInt(0)) {
      throw new UnprocessableEntityException("Nominal harus lebih dari 0.");
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const transaction = await tx.cashTransaction.create({
        data: {
          date: new Date(dto.date),
          type: dto.type,
          category: dto.category,
          account_id: dto.account_id,
          amount,
          note: dto.note ?? null,
          reference_type: dto.reference_type ?? null,
          reference_id: dto.reference_id ?? null,
        },
      });

      await tx.cashAccount.update({
        where: { id: dto.account_id },
        data: {
          balance:
            dto.type === 'IN'
              ? { increment: amount }
              : { decrement: amount },
        },
      });

      return transaction;
    });

    return {
      id: result.id,
      date: result.date,
      type: result.type,
      category: result.category,
      account_id: result.account_id,
      amount: result.amount.toString(),
      note: result.note,
      reference_type: result.reference_type,
      reference_id: result.reference_id,
      created_at: result.created_at,
    };
  }

  private toAccountResponse(account: CashAccount) {
    return {
      id: account.id,
      name: account.name,
      type: account.type,
      balance: account.balance.toString(),
      description: null,
      created_at: account.created_at,
      updated_at: account.updated_at,
    };
  }
}
