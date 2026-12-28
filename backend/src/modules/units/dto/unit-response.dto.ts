import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  SimStatus,
  UnitCategory,
  UnitStatus,
  UnitVisibility,
} from '@prisma/client';

/**
 * Full unit response for Super Admin and Admin. Contains sensitive fields:
 * capital_cost, supplier_id, supplier_name, initial_margin, internal_notes.
 */
export class AdminUnitResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  series!: string;

  @ApiProperty()
  model!: string;

  @ApiProperty()
  color!: string;

  @ApiProperty()
  storage!: string;

  @ApiProperty({ enum: ['IBOX', 'BEA_CUKAI', 'INTER', 'WIFI_ONLY'] })
  category!: UnitCategory;

  @ApiPropertyOptional()
  region_code?: string | null;

  @ApiProperty()
  imei_1!: string;

  @ApiPropertyOptional()
  imei_2?: string | null;

  @ApiPropertyOptional()
  serial_number?: string | null;

  @ApiPropertyOptional()
  condition?: string | null;

  @ApiPropertyOptional()
  battery_health?: number | null;

  @ApiPropertyOptional()
  cycle_count?: number | null;

  @ApiPropertyOptional()
  completeness?: string | null;

  @ApiPropertyOptional()
  warranty_status?: string | null;

  @ApiPropertyOptional()
  warranty_expiry?: string | null;

  @ApiPropertyOptional()
  imei_reg_status?: string | null;

  @ApiPropertyOptional({ enum: ['LOCKED', 'UNLOCKED', 'NOT_APPLICABLE'] })
  sim_status?: SimStatus | null;

  @ApiPropertyOptional()
  locked_carrier?: string | null;

  @ApiPropertyOptional()
  carrier_setting_status?: string | null;

  @ApiPropertyOptional()
  carrier_notes?: string | null;

  @ApiPropertyOptional()
  uses_rsim?: string | null;

  @ApiProperty({ type: [String] })
  current_connectivity!: string[];

  @ApiPropertyOptional()
  activation_status?: string | null;

  @ApiPropertyOptional()
  post_activation_connectivity?: string | null;

  @ApiPropertyOptional()
  post_activation_badge?: string | null;

  @ApiProperty({ description: 'Capital cost (Rupiah, may be number or string for BigInt)' })
  capital_cost!: number | string;

  @ApiProperty()
  additional_cost!: number | string;

  @ApiProperty()
  official_setor!: number | string;

  @ApiProperty()
  initial_margin!: number | string;

  @ApiProperty()
  posting_price!: number | string;

  @ApiProperty()
  minimum_price!: number | string;

  @ApiPropertyOptional()
  market_price_min?: number | string | null;

  @ApiPropertyOptional()
  market_price_max?: number | string | null;

  @ApiPropertyOptional()
  actual_selling_price?: number | string | null;

  @ApiProperty()
  actual_store_profit!: number | string;

  @ApiProperty({ enum: ['PENDING', 'AVAILABLE', 'SOLD', 'GARANSI', 'RETURN'] })
  status!: UnitStatus;

  @ApiProperty({ enum: ['TAMPIL_KE_SELLER', 'KHUSUS_ADMIN'] })
  visibility!: UnitVisibility;

  @ApiPropertyOptional()
  location?: string | null;

  @ApiPropertyOptional()
  internal_notes?: string | null;

  @ApiProperty()
  warranty_days!: number;

  @ApiPropertyOptional()
  warranty_start_at?: string | null;

  @ApiPropertyOptional()
  warranty_end_at?: string | null;

  @ApiProperty()
  is_deleted!: boolean;

  @ApiPropertyOptional()
  sold_by?: string | null;

  @ApiPropertyOptional()
  sold_by_name?: string | null;

  @ApiPropertyOptional()
  customer_id?: string | null;

  @ApiPropertyOptional()
  supplier_id?: string | null;

  @ApiPropertyOptional()
  supplier_name?: string | null;

  @ApiPropertyOptional()
  batch_id?: string | null;

  @ApiProperty()
  created_at!: string;

  @ApiProperty()
  updated_at!: string;
}

/**
 * Sanitized unit response for Seller (Regular & Core Team). Excludes:
 * capital_cost, supplier_id, supplier_name, initial_margin, additional_cost,
 * actual_store_profit, internal_notes.
 */
export class SellerUnitResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  series!: string;

  @ApiProperty()
  model!: string;

  @ApiProperty()
  color!: string;

  @ApiProperty()
  storage!: string;

  @ApiProperty({ enum: ['IBOX', 'BEA_CUKAI', 'INTER', 'WIFI_ONLY'] })
  category!: UnitCategory;

  @ApiPropertyOptional()
  region_code?: string | null;

  @ApiProperty()
  imei_1!: string;

  @ApiPropertyOptional()
  imei_2?: string | null;

  @ApiPropertyOptional()
  serial_number?: string | null;

  @ApiPropertyOptional()
  condition?: string | null;

  @ApiPropertyOptional()
  battery_health?: number | null;

  @ApiPropertyOptional()
  cycle_count?: number | null;

  @ApiPropertyOptional()
  completeness?: string | null;

  @ApiPropertyOptional()
  warranty_status?: string | null;

  @ApiPropertyOptional()
  warranty_expiry?: string | null;

  @ApiPropertyOptional()
  imei_reg_status?: string | null;

  @ApiPropertyOptional({ enum: ['LOCKED', 'UNLOCKED', 'NOT_APPLICABLE'] })
  sim_status?: SimStatus | null;

  @ApiPropertyOptional()
  locked_carrier?: string | null;

  @ApiPropertyOptional()
  carrier_setting_status?: string | null;

  @ApiPropertyOptional()
  carrier_notes?: string | null;

  @ApiPropertyOptional()
  uses_rsim?: string | null;

  @ApiProperty({ type: [String] })
  current_connectivity!: string[];

  @ApiPropertyOptional()
  activation_status?: string | null;

  @ApiPropertyOptional()
  post_activation_connectivity?: string | null;

  @ApiPropertyOptional()
  post_activation_badge?: string | null;

  @ApiProperty({ description: 'Official setor price visible to seller' })
  official_setor!: number | string;

  @ApiProperty()
  posting_price!: number | string;

  @ApiProperty()
  minimum_price!: number | string;

  @ApiPropertyOptional()
  market_price_min?: number | string | null;

  @ApiPropertyOptional()
  market_price_max?: number | string | null;

  @ApiPropertyOptional()
  actual_selling_price?: number | string | null;

  @ApiProperty({ enum: ['PENDING', 'AVAILABLE', 'SOLD', 'GARANSI', 'RETURN'] })
  status!: UnitStatus;

  @ApiProperty({ enum: ['TAMPIL_KE_SELLER', 'KHUSUS_ADMIN'] })
  visibility!: UnitVisibility;

  @ApiPropertyOptional()
  location?: string | null;

  @ApiProperty()
  warranty_days!: number;

  @ApiPropertyOptional()
  warranty_start_at?: string | null;

  @ApiPropertyOptional()
  warranty_end_at?: string | null;

  @ApiPropertyOptional()
  sold_by?: string | null;

  @ApiPropertyOptional()
  sold_by_name?: string | null;

  @ApiPropertyOptional()
  customer_id?: string | null;

  @ApiPropertyOptional()
  batch_id?: string | null;

  @ApiProperty()
  created_at!: string;

  @ApiProperty()
  updated_at!: string;
}
