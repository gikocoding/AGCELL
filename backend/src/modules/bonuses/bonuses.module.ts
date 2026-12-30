import { Body, Controller, Get, Module, Post, Query } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { IsInt, IsNotEmpty, IsString, Matches, Min } from "class-validator";
import { Roles } from "../../common/decorators/roles.decorator";
import { PrismaService } from "../../database/prisma.service";
import { Audit } from "../audit/audit.decorator";

class SaveBonusDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  month!: string;

  @IsString()
  @IsNotEmpty()
  seller_id!: string;

  @IsInt()
  @Min(0)
  amount!: number;
}

@Controller("bonuses")
class BonusesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  findAll(@Query("month") month: string) {
    return this.prisma.sellerBonus.findMany({ where: { month: month ?? "" } });
  }

  @Audit(
    "SET_BONUS",
    (d, req) =>
      `${req.body.month} Rp ${Number(req.body.amount).toLocaleString("id-ID")}`,
  )
  @Post()
  @Roles(UserRole.SUPER_ADMIN)
  save(@Body() dto: SaveBonusDto) {
    const { month, seller_id } = dto;
    const amount = BigInt(dto.amount);
    return this.prisma.sellerBonus.upsert({
      where: { month_seller_id: { month, seller_id } },
      create: { month, seller_id, amount },
      update: { amount },
    });
  }
}

@Module({ controllers: [BonusesController] })
export class BonusesModule {}
