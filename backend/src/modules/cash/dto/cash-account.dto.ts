import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CashAccountType } from '@prisma/client';

export class CreateCashAccountDto {
  @ApiProperty({ example: 'BCA Virtual Account' })
  @IsString()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ enum: CashAccountType, example: CashAccountType.BANK })
  @IsEnum(CashAccountType)
  type!: CashAccountType;

  @ApiPropertyOptional({ example: 1000000, description: 'Initial balance (cents/rupiah)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  initial_balance?: number;
}

export class UpdateCashAccountDto {
  @ApiPropertyOptional({ example: 'BCA Virtual Account (Updated)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;
}

export interface CashAccountResponseDto {
  id: string;
  name: string;
  type: CashAccountType;
  balance: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}
