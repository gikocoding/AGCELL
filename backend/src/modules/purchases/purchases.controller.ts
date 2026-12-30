import { Audit } from '../audit/audit.decorator';
import { codeLabel } from '../audit/audit.labels';
import {
  Body,
  Controller,
  Delete,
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
import { PurchasesService } from './purchases.service';
import {
  CreatePurchaseDto,
  AddUnitToPurchaseDto,
  UpdatePurchaseDto,
  PurchasesQueryDto,
  PayPurchaseDto,
} from './dto/purchase.dto';

@ApiTags('purchases')
@ApiBearerAuth('access-token')
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'List purchases dengan filter & pagination',
    description: 'Admin/Super Admin only. Seller tidak boleh akses.',
  })
  findAll(@Query() query: PurchasesQueryDto, @CurrentUser() user: AuthUser) {
    return this.purchasesService.findAll(query, user);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Get purchase detail dengan list units',
    description: 'Menampilkan purchase + semua unit terkait (batch_id).',
  })
  @ApiResponse({ status: 200, description: 'Purchase found' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.purchasesService.findOne(id, user);
  }

  @Audit('CREATE_PURCHASE', codeLabel)
  @Post()
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Create new purchase (Super Admin only)',
    description:
      'Create purchase baru dengan status ORDERED. Unit_count = 0, total_cost = 0. ' +
      'Gunakan POST /purchases/:id/units untuk add unit.',
  })
  @ApiResponse({ status: 201, description: 'Purchase created' })
  @ApiResponse({ status: 403, description: 'Hanya Super Admin' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  create(@Body() dto: CreatePurchaseDto, @CurrentUser() user: AuthUser) {
    return this.purchasesService.create(dto, user);
  }

  @Audit('UPDATE_PURCHASE', codeLabel)
  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Update purchase note (Super Admin only)',
  })
  @ApiResponse({ status: 200, description: 'Purchase updated' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePurchaseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.purchasesService.update(id, dto, user);
  }

  @Audit('DELETE_PURCHASE', codeLabel, 'purchase')
  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Delete purchase (Super Admin only)',
    description: 'Hanya bisa delete jika tidak ada unit terkait.',
  })
  @ApiResponse({ status: 200, description: 'Purchase deleted' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  @ApiResponse({ status: 422, description: 'Purchase masih punya unit terkait' })
  delete(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.purchasesService.delete(id, user);
  }

  @Audit('PURCHASE_ADD_UNIT', codeLabel, 'purchase')
  @Post(':id/units')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Add unit to purchase (Super Admin only)',
    description:
      'Set unit.batch_id = purchaseId. Auto recalculate unit_count & total_cost. ' +
      'Reject jika unit sudah punya batch_id.',
  })
  @ApiResponse({ status: 200, description: 'Unit added, purchase updated' })
  @ApiResponse({ status: 404, description: 'Purchase/Unit not found' })
  @ApiResponse({ status: 422, description: 'Unit sudah terkait purchase lain' })
  addUnit(
    @Param('id') purchaseId: string,
    @Body() dto: AddUnitToPurchaseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.purchasesService.addUnit(purchaseId, dto, user);
  }

  @Audit('PURCHASE_REMOVE_UNIT', codeLabel, 'purchase')
  @Delete(':id/units/:unitId')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Remove unit from purchase (Super Admin only)',
    description: 'Set unit.batch_id = null. Auto recalculate unit_count & total_cost.',
  })
  @ApiResponse({ status: 200, description: 'Unit removed, purchase updated' })
  @ApiResponse({ status: 404, description: 'Unit not found in this purchase' })
  removeUnit(
    @Param('id') purchaseId: string,
    @Param('unitId') unitId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.purchasesService.removeUnit(purchaseId, unitId, user);
  }

  @Audit('PURCHASE_RECEIVED', codeLabel, 'purchase')
  @Patch(':id/receive')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Mark purchase as RECEIVED (Super Admin only)',
    description: 'ORDERED → RECEIVED. Status units tidak berubah (masih manual set ke AVAILABLE).',
  })
  @ApiResponse({ status: 200, description: 'Purchase marked RECEIVED' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  @ApiResponse({ status: 422, description: 'Status tidak bisa diubah' })
  markReceived(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.purchasesService.markReceived(id, user);
  }

  @Audit('PURCHASE_PAID', codeLabel, 'purchase')
  @Patch(':id/pay')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Mark purchase as PAID (Super Admin only)',
    description:
      'Transaksi atomik: Purchase status → PAID, payable -= amount, ' +
      'CashAccount balance -= amount, create CashTransaction OUT.',
  })
  @ApiResponse({ status: 200, description: 'Purchase marked PAID' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  @ApiResponse({ status: 422, description: 'Purchase sudah PAID' })
  markPaid(
    @Param('id') id: string,
    @Body() dto: PayPurchaseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.purchasesService.markPaid(id, dto, user);
  }
}
