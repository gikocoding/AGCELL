import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CashTransactionType } from '@prisma/client';

export class CreateCashTransactionDto {
  @ApiProperty({ example: '2026-12-28' })
  @IsDateString()
  date!: string;

  @ApiProperty({ enum: CashTransactionType, example: CashTransactionType.IN })
  @IsEnum(CashTransactionType)
  type!: CashTransactionType;

  @ApiProperty({ example: 'Setoran Modal' })
  @IsString()
  @MaxLength(100)
  category!: string;

  @ApiProperty({ example: 'acc_cash' })
  @IsString()
  account_id!: string;

  @ApiProperty({ example: 5000000, description: 'Amount in rupiah' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amount!: number;

  @ApiPropertyOptional({ example: 'Setoran modal awal' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @ApiPropertyOptional({ example: 'Sale', description: 'Reference type (Sale, Purchase, etc)' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  reference_type?: string;

  @ApiPropertyOptional({ example: 'sale-123', description: 'Reference ID' })
  @IsOptional()
  @IsString()
  reference_id?: string;
}

export class CashTransactionQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 50;

  @ApiPropertyOptional({ description: 'Filter by account ID' })
  @IsOptional()
  @IsString()
  account_id?: string;

  @ApiPropertyOptional({ enum: CashTransactionType })
  @IsOptional()
  @IsEnum(CashTransactionType)
  type?: CashTransactionType;

  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  end_date?: string;

  @ApiPropertyOptional({ description: 'Search: category, note, reference' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}

export interface CashTransactionResponseDto {
  id: string;
  date: Date;
  type: CashTransactionType;
  category: string;
  account_id: string;
  amount: string;
  note: string | null;
  reference_type: string | null;
  reference_id: string | null;
  created_at: Date;
}
