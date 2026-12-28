import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  SimStatus,
  UnitCategory,
  UnitStatus,
  UnitVisibility,
} from '@prisma/client';

export class UnitsQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({ description: 'Free-text search: IMEI, model, series, color, region' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ description: 'Sort field, prefix with - for descending', example: '-created_at' })
  @IsOptional()
  @IsString()
  sort?: string;

  @ApiPropertyOptional({ enum: UnitStatus, description: 'Filter by unit status' })
  @IsOptional()
  @IsEnum(UnitStatus)
  status?: UnitStatus;

  @ApiPropertyOptional({ enum: UnitCategory, description: 'Filter by category' })
  @IsOptional()
  @IsEnum(UnitCategory)
  category?: UnitCategory;

  @ApiPropertyOptional({ enum: UnitVisibility, description: 'Filter by visibility (admin only)' })
  @IsOptional()
  @IsEnum(UnitVisibility)
  visibility?: UnitVisibility;

  @ApiPropertyOptional({ enum: SimStatus, description: 'Filter by SIM status' })
  @IsOptional()
  @IsEnum(SimStatus)
  simStatus?: SimStatus;

  @ApiPropertyOptional({ description: 'Filter by series (e.g., iPhone 15)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  series?: string;

  @ApiPropertyOptional({ description: 'Filter by model (e.g., iPhone 15 Pro Max)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  model?: string;

  @ApiPropertyOptional({ description: 'Filter by supplier ID' })
  @IsOptional()
  @IsString()
  supplierId?: string;

  @ApiPropertyOptional({ description: 'Filter by purchase batch ID' })
  @IsOptional()
  @IsString()
  batchId?: string;

  @ApiPropertyOptional({ description: 'Filter by sold_by user ID' })
  @IsOptional()
  @IsString()
  soldBy?: string;

  @ApiPropertyOptional({ description: 'Show soft-deleted units (admin only)', default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  includeDeleted?: boolean = false;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}
