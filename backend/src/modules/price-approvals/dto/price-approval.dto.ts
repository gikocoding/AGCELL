import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PriceApprovalStatus } from '@prisma/client';

export class CreatePriceApprovalDto {
  @ApiProperty({ example: 'unit-123' })
  @IsString()
  unit_id!: string;

  @ApiProperty({ example: 9000000, description: 'Requested selling price (rupiah)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  requested_price!: number;

  @ApiPropertyOptional({ example: 'Customer nego keras, kompetitor jual 8.5jt' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class ApprovePriceApprovalDto {
  @ApiPropertyOptional({ example: 'Approved by owner' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  resolution_note?: string;
}

export class RejectPriceApprovalDto {
  @ApiProperty({ example: 'Harga terlalu rendah, minimum 9.5jt' })
  @IsString()
  @MaxLength(500)
  resolution_note!: string;
}

export class PriceApprovalsQueryDto {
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
  limit: number = 20;

  @ApiPropertyOptional({ enum: PriceApprovalStatus })
  @IsOptional()
  @IsEnum(PriceApprovalStatus)
  status?: PriceApprovalStatus;

  @ApiPropertyOptional({ description: 'Filter by seller ID' })
  @IsOptional()
  @IsString()
  seller_id?: string;

  @ApiPropertyOptional({ description: 'Filter by unit ID' })
  @IsOptional()
  @IsString()
  unit_id?: string;

  @ApiPropertyOptional({ description: 'Search: unit model, reason' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}

export interface PriceApprovalResponseDto {
  id: string;
  unit_id: string;
  unit_model: string;
  unit_minimum_price: string;
  requested_price: string;
  seller_id: string;
  seller_name: string;
  note: string | null;
  status: PriceApprovalStatus;
  resolution_note: string | null;
  resolved_by: string | null;
  resolved_at: Date | null;
  created_at: Date;
}
