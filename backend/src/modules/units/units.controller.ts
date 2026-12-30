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
import { Audit } from '../audit/audit.decorator';
import type { AuthUser } from '../../common/types/auth-user';
import {
  BulkUpdateUnitsDto,
  CreateUnitDto,
  UpdateUnitDto,
} from './dto/unit-mutation.dto';
import { UnitsQueryDto } from './dto/units-query.dto';
import { UnitsService } from './units.service';

@ApiTags('units')
@ApiBearerAuth('access-token')
@Controller('units')
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  @Get()
  @ApiOperation({
    summary: 'List units dengan filter & pagination',
    description:
      'Regular Seller: hanya iBox/Bea Cukai + visibility=Tampil ke Seller. ' +
      'Core Team: 4 kategori + visibility=Tampil ke Seller. ' +
      'Admin/Super Admin: semua unit (termasuk internal_notes & capital_cost).',
  })
  @ApiResponse({ status: 200, description: 'Paginated units' })
  findAll(@Query() query: UnitsQueryDto, @CurrentUser() user: AuthUser) {
    return this.unitsService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail unit by ID' })
  @ApiResponse({ status: 200, description: 'Unit found' })
  @ApiResponse({ status: 403, description: 'Regular Seller mencoba akses Inter/WiFi' })
  @ApiResponse({ status: 404, description: 'Unit not found or deleted' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.unitsService.findOne(id, user);
  }

  @Post()
  @ApiOperation({
    summary: 'Create new unit',
    description:
      'Seller → status PENDING (butuh approval admin). ' +
      'Super Admin → status AVAILABLE langsung. ' +
      'Admin → 403 (read-only).',
  })
  @ApiResponse({ status: 201, description: 'Unit created' })
  @ApiResponse({ status: 409, description: 'IMEI duplicate' })
  @ApiResponse({ status: 422, description: 'IMEI gagal Luhn check' })
  create(@Body() dto: CreateUnitDto, @CurrentUser() user: AuthUser) {
    return this.unitsService.create(dto, user);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update unit',
    description: 'Seller hanya bisa ubah status PENDING/AVAILABLE & field non-sensitif.',
  })
  @ApiResponse({ status: 200, description: 'Unit updated' })
  @ApiResponse({ status: 403, description: 'Admin read-only / Seller akses ditolak' })
  @ApiResponse({ status: 404, description: 'Unit not found' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUnitDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.unitsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Soft-delete unit (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Unit soft-deleted' })
  @ApiResponse({ status: 404, description: 'Unit not found' })
  softDelete(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.unitsService.softDelete(id, user);
  }

  @Post(':id/restore')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Restore soft-deleted unit (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Unit restored' })
  @ApiResponse({ status: 404, description: 'Unit not found' })
  restore(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.unitsService.restore(id, user);
  }

  @Post('bulk-update')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Bulk update status/visibility/location (Super Admin only)',
  })
  @ApiResponse({ status: 200, description: 'Units updated' })
  bulkUpdate(@Body() dto: BulkUpdateUnitsDto, @CurrentUser() user: AuthUser) {
    return this.unitsService.bulkUpdate(dto, user);
  }
}
