-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('super_admin', 'admin', 'seller');

-- CreateEnum
CREATE TYPE "seller_group" AS ENUM ('Regular Seller', 'Core Team');

-- CreateEnum
CREATE TYPE "unit_category" AS ENUM ('iBox', 'Bea Cukai', 'Inter', 'WiFi Only');

-- CreateEnum
CREATE TYPE "unit_status" AS ENUM ('PENDING', 'AVAILABLE', 'SOLD', 'GARANSI', 'RETURN');

-- CreateEnum
CREATE TYPE "unit_visibility" AS ENUM ('Tampil ke Seller', 'Khusus Admin');

-- CreateEnum
CREATE TYPE "sim_status" AS ENUM ('SIM DIKUNCI — SIM LOCKED', 'TIDAK ADA PEMBATASAN SIM — NO SIM RESTRICTIONS', 'NOT APPLICABLE');

-- CreateEnum
CREATE TYPE "purchase_status" AS ENUM ('ORDERED', 'RECEIVED', 'PARTIAL', 'CANCELLED');

-- CreateEnum
CREATE TYPE "sale_status" AS ENUM ('PENDING', 'VERIFIED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('BANK', 'CASH');

-- CreateEnum
CREATE TYPE "cash_account_type" AS ENUM ('BANK', 'CASH', 'RESERVE');

-- CreateEnum
CREATE TYPE "cash_transaction_type" AS ENUM ('IN', 'OUT');

-- CreateEnum
CREATE TYPE "installment_status" AS ENUM ('Sudah dibayar', 'Belum dibayar');

-- CreateEnum
CREATE TYPE "supplier_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "price_approval_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "app_settings" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "store_name" TEXT NOT NULL DEFAULT 'AG CELL.id',
    "tagline" TEXT NOT NULL DEFAULT 'DEFINED BY QUALITY.',
    "store_address" TEXT,
    "store_phone" TEXT,
    "unit_warranty_days" INTEGER NOT NULL DEFAULT 30,
    "monthly_installment" BIGINT NOT NULL DEFAULT 5700000,
    "core_team_split_enabled" BOOLEAN NOT NULL DEFAULT false,
    "profit_founder_pct" DECIMAL(5,2) NOT NULL DEFAULT 40,
    "profit_investor_pct" DECIMAL(5,2) NOT NULL DEFAULT 40,
    "profit_core_team_pct" DECIMAL(5,2) NOT NULL DEFAULT 9,
    "profit_company_cash_pct" DECIMAL(5,2) NOT NULL DEFAULT 11,
    "reserve_safe_threshold" BIGINT NOT NULL DEFAULT 17100000,
    "regular_official_only" BOOLEAN NOT NULL DEFAULT true,
    "core_all_categories" BOOLEAN NOT NULL DEFAULT true,
    "admin_can_export" BOOLEAN NOT NULL DEFAULT false,
    "admin_can_view_qc" BOOLEAN NOT NULL DEFAULT false,
    "seller_can_submit_unit" BOOLEAN NOT NULL DEFAULT true,
    "seller_can_request_price" BOOLEAN NOT NULL DEFAULT true,
    "seller_can_download_media" BOOLEAN NOT NULL DEFAULT true,
    "seed_version" TEXT NOT NULL DEFAULT '9.1',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_models" (
    "id" TEXT NOT NULL,
    "series" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "colors" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "storages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "catalog_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "user_role" NOT NULL,
    "seller_group" "seller_group",
    "password_hash" TEXT NOT NULL,
    "target_margin" BIGINT NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "status" "supplier_status" NOT NULL DEFAULT 'ACTIVE',
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchases" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "supplier_id" TEXT,
    "supplier_name" TEXT NOT NULL,
    "unit_count" INTEGER NOT NULL DEFAULT 0,
    "total_cost" BIGINT NOT NULL,
    "payable" BIGINT NOT NULL DEFAULT 0,
    "status" "purchase_status" NOT NULL DEFAULT 'ORDERED',
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "purchases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phone_units" (
    "id" TEXT NOT NULL,
    "batch_id" TEXT,
    "supplier_id" TEXT,
    "supplier_name" TEXT,
    "series" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "storage" TEXT NOT NULL,
    "category" "unit_category" NOT NULL,
    "region_code" TEXT,
    "imei_1" TEXT NOT NULL,
    "imei_2" TEXT,
    "serial_number" TEXT,
    "condition" TEXT,
    "battery_health" INTEGER,
    "cycle_count" INTEGER,
    "completeness" TEXT,
    "warranty_status" TEXT,
    "warranty_expiry" DATE,
    "imei_reg_status" TEXT,
    "sim_status" "sim_status",
    "locked_carrier" TEXT,
    "carrier_setting_status" TEXT,
    "carrier_notes" TEXT,
    "uses_rsim" TEXT,
    "current_connectivity" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "activation_status" TEXT,
    "post_activation_connectivity" TEXT,
    "post_activation_badge" TEXT,
    "capital_cost" BIGINT NOT NULL,
    "additional_cost" BIGINT NOT NULL DEFAULT 0,
    "official_setor" BIGINT NOT NULL,
    "initial_margin" BIGINT NOT NULL DEFAULT 0,
    "posting_price" BIGINT NOT NULL,
    "minimum_price" BIGINT NOT NULL,
    "market_price_min" BIGINT,
    "market_price_max" BIGINT,
    "actual_selling_price" BIGINT,
    "actual_store_profit" BIGINT NOT NULL DEFAULT 0,
    "status" "unit_status" NOT NULL DEFAULT 'PENDING',
    "visibility" "unit_visibility" NOT NULL DEFAULT 'Tampil ke Seller',
    "location" TEXT,
    "internal_notes" TEXT,
    "warranty_days" INTEGER NOT NULL DEFAULT 30,
    "warranty_start_at" TIMESTAMPTZ(6),
    "warranty_end_at" TIMESTAMPTZ(6),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "sold_by" TEXT,
    "sold_by_name" TEXT,
    "customer_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "phone_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales" (
    "id" TEXT NOT NULL,
    "invoice" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "storage" TEXT NOT NULL,
    "category" "unit_category" NOT NULL,
    "imei_1" TEXT NOT NULL,
    "seller_id" TEXT,
    "seller_name" TEXT NOT NULL,
    "customer_id" TEXT,
    "capital_cost" BIGINT NOT NULL,
    "official_setor" BIGINT NOT NULL,
    "actual_selling_price" BIGINT NOT NULL,
    "toko_margin" BIGINT NOT NULL,
    "seller_spread" BIGINT NOT NULL,
    "payment_method" "payment_method" NOT NULL,
    "status" "sale_status" NOT NULL DEFAULT 'PENDING',
    "verified_at" TIMESTAMPTZ(6),
    "verified_by" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_accounts" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "cash_account_type" NOT NULL,
    "balance" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "cash_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_transactions" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" "cash_transaction_type" NOT NULL,
    "category" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "note" TEXT,
    "reference_type" TEXT,
    "reference_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cash_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "installments" (
    "id" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "due_date" TIMESTAMPTZ(6) NOT NULL,
    "amount" BIGINT NOT NULL,
    "status" "installment_status" NOT NULL DEFAULT 'Belum dibayar',
    "paid_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "installments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_approvals" (
    "id" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "requested_price" BIGINT NOT NULL,
    "status" "price_approval_status" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "resolution_note" TEXT,
    "resolved_by" TEXT,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media" (
    "id" TEXT NOT NULL,
    "unit_id" TEXT,
    "bucket" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "original_name" TEXT,
    "mime_type" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "alt_text" TEXT,
    "uploaded_by" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_user_id" TEXT,
    "actor_username" TEXT NOT NULL,
    "actor_role" "user_role",
    "action" TEXT NOT NULL,
    "detail" TEXT,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "request_id" TEXT,
    "ip_address" TEXT,
    "metadata" JSONB,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "catalog_models_series_idx" ON "catalog_models"("series");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_models_series_model_key" ON "catalog_models"("series", "model");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_seller_group_idx" ON "users"("seller_group");

-- CreateIndex
CREATE INDEX "users_active_idx" ON "users"("active");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "suppliers_status_idx" ON "suppliers"("status");

-- CreateIndex
CREATE INDEX "customers_name_idx" ON "customers"("name");

-- CreateIndex
CREATE INDEX "customers_phone_idx" ON "customers"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "purchases_code_key" ON "purchases"("code");

-- CreateIndex
CREATE INDEX "purchases_supplier_id_idx" ON "purchases"("supplier_id");

-- CreateIndex
CREATE INDEX "purchases_status_idx" ON "purchases"("status");

-- CreateIndex
CREATE INDEX "purchases_date_idx" ON "purchases"("date");

-- CreateIndex
CREATE UNIQUE INDEX "phone_units_imei_1_key" ON "phone_units"("imei_1");

-- CreateIndex
CREATE UNIQUE INDEX "phone_units_imei_2_key" ON "phone_units"("imei_2");

-- CreateIndex
CREATE INDEX "phone_units_status_is_deleted_idx" ON "phone_units"("status", "is_deleted");

-- CreateIndex
CREATE INDEX "phone_units_category_idx" ON "phone_units"("category");

-- CreateIndex
CREATE INDEX "phone_units_series_model_idx" ON "phone_units"("series", "model");

-- CreateIndex
CREATE INDEX "phone_units_visibility_idx" ON "phone_units"("visibility");

-- CreateIndex
CREATE INDEX "phone_units_batch_id_idx" ON "phone_units"("batch_id");

-- CreateIndex
CREATE INDEX "phone_units_supplier_id_idx" ON "phone_units"("supplier_id");

-- CreateIndex
CREATE INDEX "phone_units_sold_by_idx" ON "phone_units"("sold_by");

-- CreateIndex
CREATE INDEX "phone_units_customer_id_idx" ON "phone_units"("customer_id");

-- CreateIndex
CREATE INDEX "phone_units_created_at_idx" ON "phone_units"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "sales_invoice_key" ON "sales"("invoice");

-- CreateIndex
CREATE INDEX "sales_status_idx" ON "sales"("status");

-- CreateIndex
CREATE INDEX "sales_seller_id_idx" ON "sales"("seller_id");

-- CreateIndex
CREATE INDEX "sales_unit_id_idx" ON "sales"("unit_id");

-- CreateIndex
CREATE INDEX "sales_customer_id_idx" ON "sales"("customer_id");

-- CreateIndex
CREATE INDEX "sales_created_at_idx" ON "sales"("created_at");

-- CreateIndex
CREATE INDEX "cash_accounts_type_idx" ON "cash_accounts"("type");

-- CreateIndex
CREATE INDEX "cash_transactions_account_id_date_idx" ON "cash_transactions"("account_id", "date");

-- CreateIndex
CREATE INDEX "cash_transactions_type_category_idx" ON "cash_transactions"("type", "category");

-- CreateIndex
CREATE INDEX "cash_transactions_reference_type_reference_id_idx" ON "cash_transactions"("reference_type", "reference_id");

-- CreateIndex
CREATE UNIQUE INDEX "installments_month_key" ON "installments"("month");

-- CreateIndex
CREATE INDEX "price_approvals_status_idx" ON "price_approvals"("status");

-- CreateIndex
CREATE INDEX "price_approvals_seller_id_idx" ON "price_approvals"("seller_id");

-- CreateIndex
CREATE INDEX "price_approvals_unit_id_idx" ON "price_approvals"("unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "media_object_key_key" ON "media"("object_key");

-- CreateIndex
CREATE INDEX "media_unit_id_idx" ON "media"("unit_id");

-- CreateIndex
CREATE INDEX "media_uploaded_by_idx" ON "media"("uploaded_by");

-- CreateIndex
CREATE INDEX "audit_logs_at_idx" ON "audit_logs"("at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phone_units" ADD CONSTRAINT "phone_units_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "purchases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phone_units" ADD CONSTRAINT "phone_units_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phone_units" ADD CONSTRAINT "phone_units_sold_by_fkey" FOREIGN KEY ("sold_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phone_units" ADD CONSTRAINT "phone_units_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "phone_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "cash_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_approvals" ADD CONSTRAINT "price_approvals_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "phone_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_approvals" ADD CONSTRAINT "price_approvals_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_approvals" ADD CONSTRAINT "price_approvals_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "phone_units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
