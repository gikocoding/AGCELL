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
import { PaymentMethod, PurchaseStatus } from '@prisma/client';

export class CreatePurchaseDto {
  @ApiProperty({ example: 'sup_ibox' })
  @IsString()
  supplier_id!: string;

  @ApiProperty({ example: '2026-12-28' })
  @IsDateString()
  date!: string;

  @ApiPropertyOptional({ example: 'Pembelian batch Desember' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class AddUnitToPurchaseDto {
  @ApiProperty({ example: 'unit-123' })
  @IsString()
  unit_id!: string;
}

export class VerifyPurchaseDto {
  @ApiPropertyOptional({ example: 'Verified by admin' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class UpdatePurchaseDto {
  @ApiPropertyOptional({ example: 'Updated note' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class PayPurchaseDto {
  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.BANK })
  @IsEnum(PaymentMethod)
  payment_method!: PaymentMethod;

  @ApiProperty({ example: 50000000, description: 'Amount paid (rupiah)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amount!: number;

  @ApiPropertyOptional({ example: 'TF ke supplier' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class PurchasesQueryDto {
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

  @ApiPropertyOptional({ enum: PurchaseStatus })
  @IsOptional()
  @IsEnum(PurchaseStatus)
  status?: PurchaseStatus;

  @ApiPropertyOptional({ description: 'Filter by supplier ID' })
  @IsOptional()
  @IsString()
  supplier_id?: string;

  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  end_date?: string;

  @ApiPropertyOptional({ description: 'Search: code, supplier name, note' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}

export interface PurchaseResponseDto {
  id: string;
  code: string;
  date: Date;
  supplier_id: string | null;
  supplier_name: string;
  unit_count: number;
  total_cost: string;
  payable: string;
  status: PurchaseStatus;
  note: string | null;
  created_at: Date;
  updated_at: Date;
}
