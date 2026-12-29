import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { Prisma, Purchase } from "@prisma/client";
import { PurchaseStatus, UserRole } from "@prisma/client";
import type { AuthUser } from "../../common/types/auth-user";
import { PrismaService } from "../../database/prisma.service";
import { paginated } from "../../common/dto/pagination-query.dto";
import {
  CreatePurchaseDto,
  AddUnitToPurchaseDto,
  UpdatePurchaseDto,
  PurchasesQueryDto,
  PayPurchaseDto,
} from "./dto/purchase.dto";

@Injectable()
export class PurchasesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePurchaseDto, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException("Seller tidak memiliki akses ke purchases.");
    }

    const supplier = await this.prisma.supplier.findUnique({
      where: { id: dto.supplier_id },
    });

    if (!supplier) {
      throw new NotFoundException(
        `Supplier ${dto.supplier_id} tidak ditemukan.`,
      );
    }

    const count = await this.prisma.purchase.count();
    const code = `PUR-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

    const purchase = await this.prisma.purchase.create({
      data: {
        code,
        date: new Date(dto.date),
        supplier_id: dto.supplier_id,
        supplier_name: supplier.name,
        unit_count: 0,
        total_cost: BigInt(0),
        payable: BigInt(0),
        status: PurchaseStatus.ORDERED,
        note: dto.note ?? null,
      },
    });

    return this.toResponse(purchase);
  }

  async findAll(query: PurchasesQueryDto, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException("Seller tidak memiliki akses ke purchases.");
    }

    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.supplier_id) {
      where.supplier_id = query.supplier_id;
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
        { code: { contains: query.search, mode: "insensitive" } },
        { supplier_name: { contains: query.search, mode: "insensitive" } },
        { note: { contains: query.search, mode: "insensitive" } },
      ];
    }

    const [purchases, total] = await Promise.all([
      this.prisma.purchase.findMany({
        where,
        skip: query.skip,
        take: query.limit,
        orderBy: [{ date: "desc" }, { created_at: "desc" }],
      }),
      this.prisma.purchase.count({ where }),
    ]);

    const mapped = purchases.map((p) => this.toResponse(p));

    return paginated(mapped, total, query);
  }

  async findOne(id: string, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException("Seller tidak memiliki akses ke purchases.");
    }

    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
      include: {
        units: {
          select: {
            id: true,
            series: true,
            model: true,
            color: true,
            storage: true,
            imei_1: true,
            capital_cost: true,
            status: true,
          },
        },
      },
    });

    if (!purchase) {
      throw new NotFoundException("Purchase tidak ditemukan.");
    }

    return {
      ...this.toResponse(purchase),
      units: purchase.units.map((u) => ({
        id: u.id,
        series: u.series,
        model: u.model,
        color: u.color,
        storage: u.storage,
        imei_1: u.imei_1,
        capital_cost: u.capital_cost.toString(),
        status: u.status,
      })),
    };
  }

  async update(id: string, dto: UpdatePurchaseDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat update purchase.",
      );
    }

    const existing = await this.prisma.purchase.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException("Purchase tidak ditemukan.");
    }

    const updated = await this.prisma.purchase.update({
      where: { id },
      data: {
        note: dto.note ?? existing.note,
      },
    });

    return this.toResponse(updated);
  }

  async delete(id: string, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat delete purchase.",
      );
    }

    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
      include: { units: true },
    });

    if (!purchase) {
      throw new NotFoundException("Purchase tidak ditemukan.");
    }

    if (purchase.units.length > 0) {
      throw new UnprocessableEntityException(
        `Tidak dapat menghapus purchase dengan ${purchase.units.length} unit terkait.`,
      );
    }

    await this.prisma.purchase.delete({ where: { id } });

    return { message: "Purchase berhasil dihapus." };
  }

  async addUnit(purchaseId: string, dto: AddUnitToPurchaseDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat menambah unit ke purchase.",
      );
    }

    const purchase = await this.prisma.purchase.findUnique({
      where: { id: purchaseId },
    });

    if (!purchase) {
      throw new NotFoundException("Purchase tidak ditemukan.");
    }

    const unit = await this.prisma.phoneUnit.findUnique({
      where: { id: dto.unit_id },
    });

    if (!unit) {
      throw new NotFoundException("Unit tidak ditemukan.");
    }

    if (unit.batch_id) {
      throw new UnprocessableEntityException(
        "Unit sudah terkait dengan purchase lain.",
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.phoneUnit.updateMany({
        where: { id: dto.unit_id, batch_id: null, is_deleted: false },
        data: { batch_id: purchaseId },
      });
      if (claimed.count === 0) {
        throw new UnprocessableEntityException("Unit tidak bisa ditambahkan.");
      }
      await this.recalculate(tx, purchaseId);
    });

    return this.findOne(purchaseId, user);
  }

  async removeUnit(purchaseId: string, unitId: string, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat remove unit dari purchase.",
      );
    }

    const unit = await this.prisma.phoneUnit.findUnique({
      where: { id: unitId },
    });

    if (!unit || unit.batch_id !== purchaseId) {
      throw new NotFoundException("Unit tidak ditemukan dalam purchase ini.");
    }

    await this.prisma.$transaction(async (tx) => {
      const released = await tx.phoneUnit.updateMany({
        where: { id: unitId, batch_id: purchaseId },
        data: { batch_id: null },
      });
      if (released.count === 0) {
        throw new UnprocessableEntityException("Unit sudah dikeluarkan.");
      }
      await this.recalculate(tx, purchaseId);
    });

    return this.findOne(purchaseId, user);
  }

  async markReceived(id: string, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat mark purchase RECEIVED.",
      );
    }

    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
    });

    if (!purchase) {
      throw new NotFoundException("Purchase tidak ditemukan.");
    }

    if (purchase.status === PurchaseStatus.RECEIVED) {
      throw new UnprocessableEntityException(
        `Purchase status ${purchase.status} tidak bisa diubah ke RECEIVED.`,
      );
    }

    const updated = await this.prisma.purchase.update({
      where: { id },
      data: { status: PurchaseStatus.RECEIVED },
    });

    return this.toResponse(updated);
  }

  async markPaid(id: string, dto: PayPurchaseDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat mark purchase PAID.",
      );
    }

    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
    });

    if (!purchase) {
      throw new NotFoundException("Purchase tidak ditemukan.");
    }

    const amount = BigInt(dto.amount);

    if (amount <= BigInt(0)) {
      throw new UnprocessableEntityException("Nominal harus lebih dari 0.");
    }

    await this.prisma.$transaction(async (tx) => {
      const paid = await tx.purchase.updateMany({
        where: { id, payable: { gte: amount } },
        data: { payable: { decrement: amount } },
      });
      if (paid.count === 0) {
        throw new UnprocessableEntityException("Nominal melebihi sisa hutang.");
      }

      const accountId = dto.payment_method === "CASH" ? "acc_cash" : "acc_bca";

      await tx.cashAccount.update({
        where: { id: accountId },
        data: { balance: { decrement: amount } },
      });

      await tx.cashTransaction.create({
        data: {
          date: new Date(),
          type: "OUT",
          category: "Pembayaran Pembelian",
          account_id: accountId,
          amount,
          note: dto.note ?? `Pembayaran ${purchase.code}`,
          reference_type: "Purchase",
          reference_id: id,
        },
      });
    });

    return this.findOne(id, user);
  }

  private async recalculate(tx: Prisma.TransactionClient, purchaseId: string) {
    // update ini sekaligus mengunci baris PO sampai transaksi selesai
    const purchase = await tx.purchase.update({
      where: { id: purchaseId },
      data: { updated_at: new Date() },
    });
    const paid = purchase.total_cost - purchase.payable;

    const units = await tx.phoneUnit.findMany({
      where: { batch_id: purchaseId },
    });
    const totalCost = units.reduce(
      (sum, u) => sum + BigInt(u.capital_cost),
      BigInt(0),
    );

    if (totalCost < paid) {
      throw new UnprocessableEntityException(
        "Total PO jadi lebih kecil dari yang sudah dibayar.",
      );
    }

    await tx.purchase.update({
      where: { id: purchaseId },
      data: {
        unit_count: units.length,
        total_cost: totalCost,
        payable: totalCost - paid,
      },
    });
  }

  private toResponse(purchase: Purchase) {
    return {
      id: purchase.id,
      code: purchase.code,
      date: purchase.date,
      supplier_id: purchase.supplier_id,
      supplier_name: purchase.supplier_name,
      unit_count: purchase.unit_count,
      total_cost: purchase.total_cost.toString(),
      payable: purchase.payable.toString(),
      status: purchase.status,
      note: purchase.note,
      created_at: purchase.created_at,
      updated_at: purchase.updated_at,
    };
  }
}
