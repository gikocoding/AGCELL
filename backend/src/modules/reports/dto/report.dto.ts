import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ReportType {
  INVENTORY_SUMMARY = 'inventory_summary',
  SALES_SUMMARY = 'sales_summary',
  SELLER_PERFORMANCE = 'seller_performance',
  PROFIT_SPLIT = 'profit_split',
  CASH_FLOW = 'cash_flow',
  PURCHASE_SUMMARY = 'purchase_summary',
}

export class DashboardQueryDto {
  @ApiPropertyOptional({ description: 'Start date for metrics (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiPropertyOptional({ description: 'End date for metrics (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  end_date?: string;
}

export class ReportQueryDto {
  @ApiProperty({ enum: ReportType, example: ReportType.SALES_SUMMARY })
  @IsEnum(ReportType)
  type!: ReportType;

  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  end_date?: string;

  @ApiPropertyOptional({ description: 'Filter by seller ID' })
  @IsOptional()
  @IsString()
  seller_id?: string;

  @ApiPropertyOptional({ description: 'Filter by category' })
  @IsOptional()
  @IsString()
  category?: string;
}

export interface DashboardMetrics {
  inventory: {
    total_units: number;
    available: number;
    sold: number;
    pending: number;
    total_capital: string;
    total_expected_revenue: string;
  };
  sales: {
    total_sales: number;
    total_revenue: string;
    total_profit: string;
    pending_verification: number;
  };
  cash: {
    total_balance: string;
    accounts: Array<{
      id: string;
      name: string;
      type: string;
      balance: string;
    }>;
  };
  top_sellers: Array<{
    seller_id: string | null;
    seller_name: string;
    total_sales: number;
    total_revenue: string;
  }>;
}

export interface InventoryReportItem {
  unit_id: string;
  series: string;
  model: string;
  color: string;
  storage: string;
  imei_1: string;
  status: string;
  category: string;
  capital_cost: string;
  minimum_price: string;
  supplier_name: string | null;
  created_at: Date;
}

export interface SalesReportItem {
  sale_id: string;
  invoice: string;
  date: Date;
  model: string;
  imei_1: string;
  seller_name: string;
  customer_name: string | null;
  actual_selling_price: string;
  capital_cost: string;
  toko_margin: string;
  seller_spread: string;
  payment_method: string;
  official_setor: string;
  status: string;
}

export interface SellerPerformanceItem {
  seller_id: string | null;
  seller_name: string;
  total_sales: number;
  total_revenue: string;
  total_profit: string;
  avg_transaction: string;
}

export interface ProfitSplitItem {
  sale_id: string;
  invoice: string;
  date: Date;
  model: string;
  toko_margin: string;
  founder_share: string;
  investor_share: string;
  coo_share: string;
  cto_share: string;
  cfo_share: string;
}

export interface CashFlowItem {
  date: Date;
  type: string;
  category: string;
  account_name: string;
  amount: string;
  note: string | null;
  reference_type: string | null;
}

export interface PurchaseReportItem {
  purchase_id: string;
  code: string;
  date: Date;
  supplier_name: string;
  unit_count: number;
  total_cost: string;
  payable: string;
  status: string;
}
