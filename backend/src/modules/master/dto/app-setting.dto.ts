import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfitSplitDto {
  @ApiProperty({ example: 40, minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  founder!: number;

  @ApiProperty({ example: 40, minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  investor!: number;

  @ApiProperty({ example: 9, minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  coreTeam!: number;

  @ApiProperty({ example: 11, minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  companyCash!: number;
}

export class PermissionsDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  regularOfficialOnly!: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  coreAllCategories!: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  adminCanExport?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  adminCanViewQc?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  sellerCanSubmitUnit?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  sellerCanRequestPrice?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  sellerCanDownloadMedia?: boolean;
}

export class AppSettingResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  store_name!: string;

  @ApiProperty()
  tagline!: string;

  @ApiPropertyOptional()
  store_address?: string | null;

  @ApiPropertyOptional()
  store_phone?: string | null;

  @ApiProperty()
  unit_warranty_days!: number;

  @ApiProperty({ description: 'Monthly installment (Rupiah)' })
  monthly_installment!: number | string | bigint;

  @ApiProperty()
  core_team_split_enabled!: boolean;

  @ApiProperty()
  profitSplit!: ProfitSplitDto;

  @ApiProperty()
  permissions!: PermissionsDto;

  @ApiProperty({ description: 'Reserve safe threshold (Rupiah)' })
  reserve_safe_threshold!: number | string | bigint;

  @ApiProperty()
  seed_version!: string;

  @ApiProperty()
  created_at!: string;

  @ApiProperty()
  updated_at!: string;
}

export class UpdateAppSettingDto {
  @ApiPropertyOptional({ example: 'AG CELL.id' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  store_name?: string;

  @ApiPropertyOptional({ example: 'DEFINED BY QUALITY.' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  tagline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  store_address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  store_phone?: string;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  unit_warranty_days?: number;

  @ApiPropertyOptional({ example: 5700000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  monthly_installment?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  core_team_split_enabled?: boolean;

  @ApiPropertyOptional({ type: ProfitSplitDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfitSplitDto)
  profitSplit?: ProfitSplitDto;

  @ApiPropertyOptional({ type: PermissionsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PermissionsDto)
  permissions?: PermissionsDto;

  @ApiPropertyOptional({ example: 17100000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  reserve_safe_threshold?: number;
}
