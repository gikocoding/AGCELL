import { Audit } from '../audit/audit.decorator';
import { installmentLabel } from '../audit/audit.labels';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
} from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { IsBoolean } from "class-validator";
import { Roles } from "../../common/decorators/roles.decorator";
import { InstallmentsService } from "./installments.service";

class SetPaidDto {
  @IsBoolean()
  paid!: boolean;
}

@Controller("installments")
export class InstallmentsController {
  constructor(private readonly service: InstallmentsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  findAll() {
    return this.service.findAll();
  }

  @Audit((_, req) => (req.body.paid ? 'INSTALLMENT_PAID' : 'INSTALLMENT_UNPAID'), installmentLabel)
  @Patch(":month")
  @Roles(UserRole.SUPER_ADMIN)
  setPaid(
    @Param("month", ParseIntPipe) month: number,
    @Body() dto: SetPaidDto,
  ) {
    return this.service.setPaid(month, dto.paid);
  }
}
