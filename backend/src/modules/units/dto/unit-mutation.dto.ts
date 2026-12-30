import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  SimStatus,
  UnitCategory,
  UnitStatus,
  UnitVisibility,
} from '@prisma/client';

export class CreateUnitDto {
  @ApiProperty({ example: 'iPhone 15' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  series!: string;

  @ApiProperty({ example: 'iPhone 15 Pro Max' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  model!: string;

  @ApiProperty({ example: 'Natural Titanium' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  color!: string;

  @ApiProperty({ example: '256GB' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  storage!: string;

  @ApiProperty({ enum: UnitCategory, example: UnitCategory.IBOX })
  @IsEnum(UnitCategory)
  category!: UnitCategory;

  @ApiPropertyOptional({ example: 'PA/A' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  region_code?: string;

  @ApiProperty({ example: '356938035643809', description: 'Full 15-digit IMEI (will be validated)' })
  @IsString()
  @MinLength(15)
  @MaxLength(15)
  imei_1!: string;

  @ApiPropertyOptional({ example: '356938035643816' })
  @IsOptional()
  @IsString()
  @MinLength(15)
  @MaxLength(15)
  imei_2?: string;

  @ApiPropertyOptional({ example: 'DN380AG' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  serial_number?: string;

  @ApiPropertyOptional({ example: 'Like New (99%)' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  condition?: string;

  @ApiPropertyOptional({ example: 94, minimum: 0, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  battery_health?: number;

  @ApiPropertyOptional({ example: 168 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cycle_count?: number;

  @ApiPropertyOptional({ example: 'Fullset Ori' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  completeness?: string;

  @ApiPropertyOptional({ example: 'Garansi Aktif' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  warranty_status?: string;

  @ApiPropertyOptional({ example: '2027-08-15' })
  @IsOptional()
  @IsDateString()
  warranty_expiry?: string;

  @ApiPropertyOptional({ example: 'RESMI BEACUKAI' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  imei_reg_status?: string;

  @ApiPropertyOptional({ enum: SimStatus })
  @IsOptional()
  @IsEnum(SimStatus)
  sim_status?: SimStatus;

  @ApiPropertyOptional({ example: 'AT&T' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  locked_carrier?: string;

  @ApiPropertyOptional({ example: 'Belum Disetting' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  carrier_setting_status?: string;

  @ApiPropertyOptional({ example: 'Setting AT&T dengan RSIM QPE.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  carrier_notes?: string;

  @ApiPropertyOptional({ example: 'Ya' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  uses_rsim?: string;

  @ApiPropertyOptional({ example: ['Telkomsel', 'by.U'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  current_connectivity?: string[];

  @ApiPropertyOptional({ example: 'Sudah Aktivasi' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  activation_status?: string;

  @ApiPropertyOptional({ example: 'All Operator — Terverifikasi' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  post_activation_connectivity?: string;

  @ApiPropertyOptional({ example: 'TERVERIFIKASI' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  post_activation_badge?: string;

  @ApiProperty({ example: 8000000, description: 'Capital cost (Rupiah)' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  capital_cost!: number;

  @ApiPropertyOptional({ example: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  additional_cost?: number;

  @ApiProperty({ example: 10500000, description: 'Official setor price (Rupiah)' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  official_setor!: number;

  @ApiProperty({ example: 11200000, description: 'Posting price (Rupiah)' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  posting_price!: number;

  @ApiProperty({ example: 10200000, description: 'Minimum selling price (Rupiah)' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minimum_price!: number;

  @ApiPropertyOptional({ example: 10400000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  market_price_min?: number;

  @ApiPropertyOptional({ example: 11500000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  market_price_max?: number;

  @ApiPropertyOptional({ enum: UnitVisibility, default: UnitVisibility.TAMPIL_KE_SELLER })
  @IsOptional()
  @IsEnum(UnitVisibility)
  visibility?: UnitVisibility;

  @ApiPropertyOptional({ example: 'Etalase Utama AG CELL' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ example: 'Unit baru masuk.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  internal_notes?: string;

  @ApiPropertyOptional({ example: 30, default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  warranty_days?: number;

  @ApiPropertyOptional({ example: 'sup_1' })
  @IsOptional()
  @IsString()
  supplier_id?: string;

  @ApiPropertyOptional({ example: 'po_1' })
  @IsOptional()
  @IsString()
  batch_id?: string;
}

export class UpdateUnitDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  series?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  model?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  color?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  storage?: string;

  @ApiPropertyOptional({ enum: UnitCategory })
  @IsOptional()
  @IsEnum(UnitCategory)
  category?: UnitCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  region_code?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(15)
  @MaxLength(15)
  imei_1?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  condition?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  battery_health?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cycle_count?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  completeness?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  warranty_status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  warranty_expiry?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  imei_reg_status?: string;

  @ApiPropertyOptional({ enum: SimStatus })
  @IsOptional()
  @IsEnum(SimStatus)
  sim_status?: SimStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  locked_carrier?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  carrier_setting_status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  carrier_notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  uses_rsim?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  current_connectivity?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  activation_status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  post_activation_connectivity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  post_activation_badge?: string;

  @ApiPropertyOptional({ description: "Capital cost (Rupiah)" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  capital_cost?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  additional_cost?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  official_setor?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  posting_price?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minimum_price?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  market_price_min?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  market_price_max?: number;

  @ApiPropertyOptional({ enum: UnitStatus })
  @IsOptional()
  @IsEnum(UnitStatus)
  status?: UnitStatus;

  @ApiPropertyOptional({ enum: UnitVisibility })
  @IsOptional()
  @IsEnum(UnitVisibility)
  visibility?: UnitVisibility;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  internal_notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  warranty_days?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplier_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  batch_id?: string;
}

export class BulkUpdateUnitsDto {
  @ApiProperty({ example: ['u_a1', 'u_a2'], description: 'Unit IDs to update' })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids!: string[];

  @ApiProperty({ description: 'Fields to update' })
  @ValidateNested()
  @Type(() => UpdateUnitDto)
  data!: UpdateUnitDto;
}
