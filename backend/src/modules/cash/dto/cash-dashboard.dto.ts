import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CashDashboardQueryDto {
  @ApiPropertyOptional({ default: 10, minimum: 5, maximum: 50, description: 'Recent transactions limit' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(50)
  recent_limit?: number = 10;
}

export interface CashDashboardResponseDto {
  accounts: Array<{
    id: string;
    name: string;
    type: string;
    balance: string;
  }>;
  total_balance: string;
  recent_transactions: Array<{
    id: string;
    date: Date;
    type: string;
    category: string;
    account_name: string;
    amount: string;
    note: string | null;
  }>;
}
