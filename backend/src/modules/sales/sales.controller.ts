import { Audit } from '../audit/audit.decorator';
import { saleLabel } from '../audit/audit.labels';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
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
import {
  CancelSaleDto,
  CreateSaleDto,
  VerifySaleDto,
} from './dto/sale-mutation.dto';
import { SalesQueryDto } from './dto/sales-query.dto';
import { SalesService } from './sales.service';

@ApiTags('sales')
@ApiBearerAuth('access-token')
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @ApiOperation({
    summary: 'List sales dengan filter & pagination',
    description:
      'Seller: hanya melihat sale milik sendiri (tanpa capital_cost/toko_margin). ' +
      'Admin/Super Admin: melihat semua sale (lengkap).',
  })
  findAll(@Query() query: SalesQueryDto, @CurrentUser() user: AuthUser) {
    return this.salesService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail sale by ID' })
  @ApiResponse({ status: 200, description: 'Sale found' })
  @ApiResponse({ status: 403, description: 'Seller mencoba akses sale bukan miliknya' })
  @ApiResponse({ status: 404, description: 'Sale not found' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.salesService.findOne(id, user);
  }

  @Audit('POS_SALE', saleLabel)
  @Post()
  @ApiOperation({
    summary: 'Create new sale',
    description:
      'Seller → status PENDING (butuh verify admin), unit → PENDING. ' +
      'Super Admin → status VERIFIED langsung (atomik: unit → GARANSI + warranty + kas masuk). ' +
      'Admin → 403 (read-only). ' +
      'Validasi: harga ≥ minimum_price (seller), unit status = AVAILABLE.',
  })
  @ApiResponse({ status: 201, description: 'Sale created' })
  @ApiResponse({ status: 403, description: 'Admin read-only' })
  @ApiResponse({ status: 404, description: 'Unit not found' })
  @ApiResponse({ status: 422, description: 'Harga < minimum_price / unit tidak AVAILABLE' })
  create(@Body() dto: CreateSaleDto, @CurrentUser() user: AuthUser) {
    return this.salesService.create(dto, user);
  }

  @Audit('VERIFY_SALE', saleLabel)
  @Patch(':id/verify')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Verify PENDING sale (Super Admin only)',
    description:
      'Transaksi atomik dalam $transaction Prisma: ' +
      '1. Sale status → VERIFIED ' +
      '2. Unit status → GARANSI + warranty_start_at/end_at ' +
      '3. Kas BANK/CASH balance += official_setor ' +
      '4. Create CashTransaction (IN, Setoran Penjualan). ' +
      'Rollback jika salah satu gagal.',
  })
  @ApiResponse({ status: 200, description: 'Sale verified (atomik berhasil)' })
  @ApiResponse({ status: 404, description: 'Sale not found' })
  @ApiResponse({ status: 422, description: 'Sale status bukan PENDING' })
  verify(
    @Param('id') id: string,
    @Body() dto: VerifySaleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.salesService.verify(id, dto, user);
  }

  @Audit('CANCEL_SALE', saleLabel)
  @Patch(':id/cancel')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Cancel sale (Super Admin only)',
    description:
      'Reversal atomik: Sale → CANCELLED, Unit → AVAILABLE (reset sold_by/warranty). ' +
      'Jika sale sudah VERIFIED, kas balance dikurangi + create CashTransaction OUT.',
  })
  @ApiResponse({ status: 200, description: 'Sale cancelled' })
  @ApiResponse({ status: 404, description: 'Sale not found' })
  @ApiResponse({ status: 422, description: 'Sale sudah dibatalkan' })
  cancel(
    @Param('id') id: string,
    @Body() dto: CancelSaleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.salesService.cancel(id, dto, user);
  }
}
