import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/types/auth-user';
import { ReportsService } from './reports.service';
import { DashboardQueryDto, ReportQueryDto } from './dto/report.dto';

@ApiTags('reports')
@ApiBearerAuth('access-token')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Dashboard metrics (Admin/Super Admin only)',
    description:
      'Menampilkan metrics: inventory summary, sales summary, cash balance, top sellers. ' +
      'Seller tidak boleh akses.',
  })
  @ApiResponse({ status: 200, description: 'Dashboard metrics' })
  @ApiResponse({ status: 403, description: 'Seller tidak memiliki akses' })
  getDashboard(@Query() query: DashboardQueryDto, @CurrentUser() user: AuthUser) {
    return this.reportsService.getDashboard(query, user);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Generate report by type (Admin/Super Admin only)',
    description:
      'Report types: ' +
      'inventory_summary, sales_summary, seller_performance, profit_split, cash_flow, purchase_summary. ' +
      'Gunakan query params untuk filter (start_date, end_date, seller_id, category).',
  })
  @ApiResponse({ status: 200, description: 'Report data' })
  @ApiResponse({ status: 403, description: 'Seller tidak memiliki akses' })
  getReport(@Query() query: ReportQueryDto, @CurrentUser() user: AuthUser) {
    return this.reportsService.getReport(query, user);
  }
}
