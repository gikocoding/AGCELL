import { Audit } from '../audit/audit.decorator';
import { nameLabel, cashLabel } from '../audit/audit.labels';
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
import { CashService } from './cash.service';
import {
  CreateCashAccountDto,
  UpdateCashAccountDto,
} from './dto/cash-account.dto';
import {
  CreateCashTransactionDto,
  CashTransactionQueryDto,
} from './dto/cash-transaction.dto';
import { CashDashboardQueryDto } from './dto/cash-dashboard.dto';

@ApiTags('cash')
@ApiBearerAuth('access-token')
@Controller('cash')
export class CashController {
  constructor(private readonly cashService: CashService) {}

  @Get('dashboard')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Dashboard kas (Admin/Super Admin only)',
    description:
      'Menampilkan semua cash accounts + total balance + recent transactions. Seller tidak boleh akses.',
  })
  @ApiResponse({ status: 200, description: 'Dashboard data' })
  @ApiResponse({ status: 403, description: 'Seller tidak memiliki akses' })
  getDashboard(
    @Query() query: CashDashboardQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.cashService.getDashboard(query, user);
  }

  @Get('accounts')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'List cash accounts (Admin/Super Admin only)' })
  listAccounts(@CurrentUser() user: AuthUser) {
    return this.cashService.listAccounts(user);
  }

  @Get('accounts/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get cash account by ID' })
  @ApiResponse({ status: 200, description: 'Account found' })
  @ApiResponse({ status: 404, description: 'Account not found' })
  getAccount(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.cashService.getAccount(id, user);
  }

  @Audit('CREATE_CASH_ACCOUNT', nameLabel)
  @Post('accounts')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Create new cash account (Super Admin only)',
    description:
      'Jika initial_balance > 0, akan otomatis create CashTransaction IN (Saldo Awal).',
  })
  @ApiResponse({ status: 201, description: 'Account created' })
  @ApiResponse({ status: 403, description: 'Hanya Super Admin' })
  createAccount(
    @Body() dto: CreateCashAccountDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.cashService.createAccount(dto, user);
  }

  @Audit('UPDATE_CASH_ACCOUNT', nameLabel)
  @Patch('accounts/:id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Update cash account (Super Admin only)',
    description: 'Hanya update name. Balance tidak bisa diubah manual.',
  })
  @ApiResponse({ status: 200, description: 'Account updated' })
  @ApiResponse({ status: 404, description: 'Account not found' })
  updateAccount(
    @Param('id') id: string,
    @Body() dto: UpdateCashAccountDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.cashService.updateAccount(id, dto, user);
  }

  @Audit('DELETE_CASH_ACCOUNT', nameLabel, 'cashAccount')
  @Delete('accounts/:id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Delete cash account (Super Admin only)',
    description: 'Hanya bisa delete jika balance = 0.',
  })
  @ApiResponse({ status: 200, description: 'Account deleted' })
  @ApiResponse({ status: 404, description: 'Account not found' })
  @ApiResponse({ status: 422, description: 'Balance tidak 0' })
  deleteAccount(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.cashService.deleteAccount(id, user);
  }

  @Get('transactions')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'List cash transactions dengan filter & pagination',
    description: 'Admin/Super Admin only. Seller tidak boleh akses.',
  })
  listTransactions(
    @Query() query: CashTransactionQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.cashService.listTransactions(query, user);
  }

  @Get('transactions/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get cash transaction by ID' })
  @ApiResponse({ status: 200, description: 'Transaction found' })
  @ApiResponse({ status: 404, description: 'Transaction not found' })
  getTransaction(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.cashService.getTransaction(id, user);
  }

  @Audit('CASH_TRANSACTION', cashLabel)
  @Post('transactions')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Create manual cash transaction (Super Admin only)',
    description:
      'Transaksi atomik: Create CashTransaction + update CashAccount balance. ' +
      'Type IN → balance++, Type OUT → balance--.',
  })
  @ApiResponse({ status: 201, description: 'Transaction created' })
  @ApiResponse({ status: 403, description: 'Hanya Super Admin' })
  @ApiResponse({ status: 404, description: 'Account not found' })
  createTransaction(
    @Body() dto: CreateCashTransactionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.cashService.createTransaction(dto, user);
  }
}
