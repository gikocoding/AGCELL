import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class CreateSaleDto {
  @ApiProperty({ example: 'u_a1', description: 'Unit ID to sell' })
  @IsString()
  @IsNotEmpty()
  unit_id!: string;

  @ApiProperty({ example: 11200000, description: 'Actual selling price (Rupiah)' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  actual_selling_price!: number;

  @ApiPropertyOptional({ example: 0, default: 0, description: 'Extra cost (ongkir, asuransi, dll)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  extra_cost?: number;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.BANK })
  @IsEnum(PaymentMethod)
  payment_method!: PaymentMethod;

  @ApiPropertyOptional({ example: 'c_1', description: 'Customer ID (optional)' })
  @IsOptional()
  @IsString()
  customer_id?: string;

  @ApiPropertyOptional({ example: 'Cash payment, no receipt requested' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class VerifySaleDto {
  @ApiPropertyOptional({ example: 'Verified by Super Admin' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class CancelSaleDto {
  @ApiProperty({ example: 'Customer changed mind' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
