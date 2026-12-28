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
import { PriceApprovalsService } from './price-approvals.service';
import {
  CreatePriceApprovalDto,
  ApprovePriceApprovalDto,
  RejectPriceApprovalDto,
  PriceApprovalsQueryDto,
} from './dto/price-approval.dto';

@ApiTags('price-approvals')
@ApiBearerAuth('access-token')
@Controller('price-approvals')
export class PriceApprovalsController {
  constructor(private readonly priceApprovalsService: PriceApprovalsService) {}

  @Get()
  @ApiOperation({
    summary: 'List price approvals dengan filter & pagination',
    description:
      'Seller: hanya melihat approval milik sendiri. ' +
      'Admin/Super Admin: melihat semua approval.',
  })
  findAll(@Query() query: PriceApprovalsQueryDto, @CurrentUser() user: AuthUser) {
    return this.priceApprovalsService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get price approval detail',
  })
  @ApiResponse({ status: 200, description: 'Price approval found' })
  @ApiResponse({ status: 403, description: 'Seller mencoba akses approval bukan miliknya' })
  @ApiResponse({ status: 404, description: 'Price approval not found' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.priceApprovalsService.findOne(id, user);
  }

  @Post()
  @Roles(UserRole.SELLER)
  @ApiOperation({
    summary: 'Create price approval request (Seller only)',
    description:
      'Seller request harga di bawah minimum_price. ' +
      'Validasi: requested_price < minimum_price, unit AVAILABLE, tidak ada pending approval untuk unit ini.',
  })
  @ApiResponse({ status: 201, description: 'Price approval created' })
  @ApiResponse({ status: 403, description: 'Hanya Seller' })
  @ApiResponse({ status: 404, description: 'Unit not found' })
  @ApiResponse({ status: 422, description: 'Validasi gagal (harga >= minimum / unit tidak AVAILABLE / sudah ada pending)' })
  create(@Body() dto: CreatePriceApprovalDto, @CurrentUser() user: AuthUser) {
    return this.priceApprovalsService.create(dto, user);
  }

  @Patch(':id/approve')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Approve price approval (Super Admin only)',
    description: 'PENDING → APPROVED. Seller kemudian bisa create sale dengan harga approved.',
  })
  @ApiResponse({ status: 200, description: 'Price approval approved' })
  @ApiResponse({ status: 403, description: 'Hanya Super Admin' })
  @ApiResponse({ status: 404, description: 'Price approval not found' })
  @ApiResponse({ status: 422, description: 'Status bukan PENDING' })
  approve(
    @Param('id') id: string,
    @Body() dto: ApprovePriceApprovalDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.priceApprovalsService.approve(id, dto, user);
  }

  @Patch(':id/reject')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Reject price approval (Super Admin only)',
    description: 'PENDING → REJECTED.',
  })
  @ApiResponse({ status: 200, description: 'Price approval rejected' })
  @ApiResponse({ status: 403, description: 'Hanya Super Admin' })
  @ApiResponse({ status: 404, description: 'Price approval not found' })
  @ApiResponse({ status: 422, description: 'Status bukan PENDING' })
  reject(
    @Param('id') id: string,
    @Body() dto: RejectPriceApprovalDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.priceApprovalsService.reject(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.SELLER)
  @ApiOperation({
    summary: 'Cancel (delete) price approval (Seller only)',
    description: 'Seller cancel pending approval milik sendiri dengan delete record.',
  })
  @ApiResponse({ status: 200, description: 'Price approval cancelled' })
  @ApiResponse({ status: 403, description: 'Hanya Seller yang bisa cancel approval sendiri' })
  @ApiResponse({ status: 404, description: 'Price approval not found' })
  @ApiResponse({ status: 422, description: 'Status bukan PENDING' })
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.priceApprovalsService.cancel(id, user);
  }
}
