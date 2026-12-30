import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma, Sale } from '@prisma/client';
import {
  CashTransactionType,
  PaymentMethod,
  SaleStatus,
  UnitStatus,
  UserRole,
  UnitVisibility,
} from "@prisma/client";
import type { AuthUser } from '../../common/types/auth-user';
import {
  getSellerAccess,
  OFFICIAL_CATEGORIES,
} from "src/common/units/seller-access";
import type { PaginatedResult } from '../../common/dto/pagination-query.dto';
import { paginated } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import type {
  CancelSaleDto,
  CreateSaleDto,
  VerifySaleDto,
} from './dto/sale-mutation.dto';
import type { SalesQueryDto } from './dto/sales-query.dto';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  private sanitizeForSeller(sale: Sale) {
    const { capital_cost: _capital, toko_margin: _margin, ...safe } = sale;
    return safe;
  }

  private toResponse(sale: Sale, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      return this.sanitizeForSeller(sale);
    }
    return sale;
  }

  private buildWhereClause(
    query: SalesQueryDto,
    user: AuthUser,
  ): Prisma.SaleWhereInput {
    const where: Prisma.SaleWhereInput = {};

    if (user.role === UserRole.SELLER) {
      where.seller_id = user.id;
    }

    if (query.status) {
      where.status = query.status;
    }
    if (query.category) {
      where.category = query.category;
    }
    if (query.payment_method) {
      where.payment_method = query.payment_method;
    }
    if (query.seller_id && user.role !== UserRole.SELLER) {
      where.seller_id = query.seller_id;
    }
    if (query.customer_id) {
      where.customer_id = query.customer_id;
    }
    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { invoice: { contains: searchTerm, mode: 'insensitive' } },
        { imei_1: { contains: searchTerm, mode: 'insensitive' } },
        { model: { contains: searchTerm, mode: 'insensitive' } },
        { seller_name: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    return where;
  }

  private parseSort(
    sortParam?: string,
  ): Prisma.SaleOrderByWithRelationInput {
    if (!sortParam) {
      return { created_at: 'desc' };
    }
    const isDesc = sortParam.startsWith('-');
    const field = isDesc ? sortParam.slice(1) : sortParam;
    const direction = isDesc ? 'desc' : 'asc';

    const allowedFields = [
      'created_at',
      'invoice',
      'actual_selling_price',
      'status',
      'seller_name',
    ];
    if (!allowedFields.includes(field)) {
      return { created_at: 'desc' };
    }

    return { [field]: direction };
  }

  async findAll(query: SalesQueryDto, user: AuthUser): Promise<PaginatedResult<unknown>> {
    const where = this.buildWhereClause(query, user);
    const orderBy = this.parseSort(query.sort);

    const [items, total] = await Promise.all([
      this.prisma.sale.findMany({
        where,
        orderBy,
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.sale.count({ where }),
    ]);

    const mapped = items.map((sale) => this.toResponse(sale, user));
    return paginated(mapped, total, query);
  }

  async findOne(id: string, user: AuthUser) {
    const sale = await this.prisma.sale.findUnique({ where: { id } });
    if (!sale) {
      throw new NotFoundException('Sale tidak ditemukan.');
    }

    if (user.role === UserRole.SELLER && sale.seller_id !== user.id) {
      throw new ForbiddenException('Akses ditolak: Sale bukan milik Anda.');
    }

    return this.toResponse(sale, user);
  }

  async create(dto: CreateSaleDto, user: AuthUser) {
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Admin bersifat Read-Only.');
    }

    const unit = await this.prisma.phoneUnit.findUnique({
      where: { id: dto.unit_id },
    });
    if (!unit || unit.is_deleted) {
      throw new NotFoundException('Unit tidak ditemukan.');
    }
    if (unit.status !== UnitStatus.AVAILABLE) {
      throw new UnprocessableEntityException(
        `Unit tidak dapat dijual (status: ${unit.status}).`,
      );
    }

        if (user.role === UserRole.SELLER) {
          if (unit.visibility !== UnitVisibility.TAMPIL_KE_SELLER) {
            throw new ForbiddenException("Akses ditolak: Unit khusus Admin.");
          }
          const { officialOnly } = await getSellerAccess(this.prisma, user);
          if (
            user.sellerGroup !== "CORE_TEAM" &&
            officialOnly &&
            !OFFICIAL_CATEGORIES.includes(unit.category)
          ) {
            throw new ForbiddenException(
              "Akses ditolak: Seller Reguler hanya dapat menjual unit resmi.",
            );
          }
        }

    if (
      user.role === UserRole.SELLER &&
      dto.actual_selling_price < Number(unit.minimum_price)
    ) {
      throw new UnprocessableEntityException(
        `Harga di bawah minimum (minimum: ${unit.minimum_price}).`,
      );
    }

    const isSeller = user.role === UserRole.SELLER;
    const status = isSeller ? SaleStatus.PENDING : SaleStatus.VERIFIED;
    const now = new Date();

    const totalSales = await this.prisma.sale.count();
    const invoice = `INV-${now.getFullYear()}-${String(totalSales + 1).padStart(4, '0')}`;

    const capitalCost = Number(unit.capital_cost);
    const officialSetor = Number(unit.official_setor);
    const tokoMargin = officialSetor - capitalCost;
    const sellerSpread =
      dto.actual_selling_price - officialSetor - (dto.extra_cost ?? 0);

   if (isSeller) {
     const sale = await this.prisma.$transaction(async (tx) => {
       const claimed = await tx.phoneUnit.updateMany({
         where: {
           id: unit.id,
           status: UnitStatus.AVAILABLE,
           is_deleted: false,
         },
         data: { status: UnitStatus.GARANSI },
       });
       if (claimed.count === 0) {
         throw new UnprocessableEntityException("Unit sudah tidak tersedia.");
       }

       return tx.sale.create({
         data: {
           invoice,
           unit_id: unit.id,
           model: unit.model,
           color: unit.color,
           storage: unit.storage,
           category: unit.category,
           imei_1: unit.imei_1,
           seller_id: user.id,
           seller_name: user.name,
           customer_id: dto.customer_id ?? null,
           capital_cost: unit.capital_cost,
           official_setor: unit.official_setor,
           actual_selling_price: BigInt(dto.actual_selling_price),
           toko_margin: BigInt(tokoMargin),
           seller_spread: BigInt(sellerSpread),
           payment_method: dto.payment_method,
           status,
           notes: dto.notes ?? null,
           created_at: now,
         },
       });
     });

     return this.sanitizeForSeller(sale);
   }

    const warrantyDays = unit.warranty_days;
    const warrantyEndAt = new Date(now.getTime() + warrantyDays * 86_400_000);

    const result = await this.prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({
        data: {
          invoice,
          unit_id: unit.id,
          model: unit.model,
          color: unit.color,
          storage: unit.storage,
          category: unit.category,
          imei_1: unit.imei_1,
          seller_id: user.id,
          seller_name: user.name,
          customer_id: dto.customer_id ?? null,
          capital_cost: unit.capital_cost,
          official_setor: unit.official_setor,
          actual_selling_price: BigInt(dto.actual_selling_price),
          toko_margin: BigInt(tokoMargin),
          seller_spread: BigInt(sellerSpread),
          payment_method: dto.payment_method,
          status: SaleStatus.VERIFIED,
          verified_at: now,
          verified_by: user.id,
          notes: dto.notes ?? null,
          created_at: now,
        },
      });

      await tx.phoneUnit.update({
        where: { id: unit.id },
        data: {
          status: UnitStatus.GARANSI,
          sold_by: user.id,
          sold_by_name: user.name,
          actual_selling_price: BigInt(dto.actual_selling_price),
          actual_store_profit: BigInt(tokoMargin),
          warranty_start_at: now,
          warranty_end_at: warrantyEndAt,
          customer_id: dto.customer_id ?? null,
        },
      });

      const accountId =
        dto.payment_method === PaymentMethod.CASH ? 'acc_cash' : 'acc_bca';

      await tx.cashAccount.update({
        where: { id: accountId },
        data: { balance: { increment: unit.official_setor } },
      });

      await tx.cashTransaction.create({
        data: {
          date: now,
          type: CashTransactionType.IN,
          category: 'Setoran Penjualan',
          account_id: accountId,
          amount: unit.official_setor,
          note: `${invoice} — ${unit.model}`,
          reference_type: 'Sale',
          reference_id: sale.id,
        },
      });

      return sale;
    });

    return result;
  }

  async verify(id: string, dto: VerifySaleDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat verify sale.');
    }

    const sale = await this.prisma.sale.findUnique({ where: { id } });
    if (!sale) {
      throw new NotFoundException('Sale tidak ditemukan.');
    }
    if (sale.status !== SaleStatus.PENDING) {
      throw new UnprocessableEntityException(
        `Sale tidak dapat diverifikasi (status: ${sale.status}).`,
      );
    }

    const unit = await this.prisma.phoneUnit.findUnique({
      where: { id: sale.unit_id },
    });

    if (!unit) {
      throw new NotFoundException('Unit tidak ditemukan.');
    }

    const now = new Date();
    const warrantyDays = unit.warranty_days;
    const warrantyEndAt = new Date(now.getTime() + warrantyDays * 86_400_000);

    const result = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.sale.updateMany({
        where: { id, status: SaleStatus.PENDING },
        data: { status: SaleStatus.VERIFIED },
      });
      if (claimed.count === 0) {
        throw new UnprocessableEntityException("Sale sudah diproses.");
      }

      const updated = await tx.sale.update({
        where: { id },
        data: {
          status: SaleStatus.VERIFIED,
          verified_at: now,
          verified_by: user.id,
          notes: dto.notes ?? sale.notes,
        },
      });

      await tx.phoneUnit.update({
        where: { id: unit.id },
        data: {
          status: UnitStatus.GARANSI,
          actual_selling_price: sale.actual_selling_price,
          actual_store_profit: sale.toko_margin,
          warranty_start_at: now,
          warranty_end_at: warrantyEndAt,
          customer_id: sale.customer_id,
        },
      });

      const accountId =
        sale.payment_method === PaymentMethod.CASH ? 'acc_cash' : 'acc_bca';

      await tx.cashAccount.update({
        where: { id: accountId },
        data: { balance: { increment: sale.official_setor } },
      });

      await tx.cashTransaction.create({
        data: {
          date: now,
          type: CashTransactionType.IN,
          category: 'Setoran Penjualan',
          account_id: accountId,
          amount: sale.official_setor,
          note: `Verifikasi ${sale.invoice} — ${sale.model}`,
          reference_type: 'Sale',
          reference_id: sale.id,
        },
      });

      return updated;
    });

    return result;
  }

  async cancel(id: string, dto: CancelSaleDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat cancel sale.');
    }

    const sale = await this.prisma.sale.findUnique({ where: { id } });
    if (!sale) {
      throw new NotFoundException('Sale tidak ditemukan.');
    }
    if (sale.status === SaleStatus.CANCELLED) {
      throw new UnprocessableEntityException('Sale sudah dibatalkan.');
    }

    const unit = await this.prisma.phoneUnit.findUnique({
      where: { id: sale.unit_id },
    });

    const result = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.sale.updateMany({
        where: { id, status: sale.status },
        data: { status: SaleStatus.CANCELLED },
      });
      if (claimed.count === 0) {
        throw new UnprocessableEntityException(
          "Status sale sudah berubah, muat ulang.",
        );
      }
      
      const updated = await tx.sale.update({
        where: { id },
        data: {
          status: SaleStatus.CANCELLED,
          notes: `${sale.notes ?? ''}\nCANCELLED: ${dto.reason}`.trim(),
        },
      });

      if (unit) {
        await tx.phoneUnit.update({
          where: { id: unit.id },
          data: {
            status: UnitStatus.AVAILABLE,
            sold_by: null,
            sold_by_name: null,
            actual_selling_price: null,
            actual_store_profit: 0n,
            warranty_start_at: null,
            warranty_end_at: null,
            customer_id: null,
          },
        });
      }

      if (sale.status === SaleStatus.VERIFIED) {
        const accountId =
          sale.payment_method === PaymentMethod.CASH ? 'acc_cash' : 'acc_bca';

        await tx.cashAccount.update({
          where: { id: accountId },
          data: { balance: { decrement: sale.official_setor } },
        });

        await tx.cashTransaction.create({
          data: {
            date: new Date(),
            type: CashTransactionType.OUT,
            category: 'Pembatalan Penjualan',
            account_id: accountId,
            amount: sale.official_setor,
            note: `Pembatalan ${sale.invoice} — ${dto.reason}`,
            reference_type: 'Sale',
            reference_id: sale.id,
          },
        });
      }

      return updated;
    });

    return result;
  }
}
