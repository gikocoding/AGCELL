import { ConflictException, Injectable } from "@nestjs/common";
import { InstallmentStatus } from "@prisma/client";
import { PrismaService } from "../../database/prisma.service";

const FIRST_DUE = Date.parse("2027-01-05T00:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class InstallmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    if ((await this.prisma.installment.count()) === 0) {
      await this.prisma.installment.createMany({
        data: Array.from({ length: 24 }, (_, i) => ({
          month: i + 1,
          due_date: new Date(FIRST_DUE + i * 30 * DAY_MS),
          amount: BigInt(5700000),
        })),
        skipDuplicates: true,
      });
    }
    return this.prisma.installment.findMany({ orderBy: { month: "asc" } });
  }

  async setPaid(month: number, paid: boolean) {
    const result = await this.prisma.installment.updateMany({
      where: {
        month,
        status: paid ? InstallmentStatus.UNPAID : InstallmentStatus.PAID,
      },
      data: {
        status: paid ? InstallmentStatus.PAID : InstallmentStatus.UNPAID,
        paid_at: paid ? new Date() : null,
      },
    });
    if (result.count === 0) {
      throw new ConflictException(
        "Status cicilan sudah berubah. Muat ulang halaman.",
      );
    }
    return this.prisma.installment.findUnique({ where: { month } });
  }
}
