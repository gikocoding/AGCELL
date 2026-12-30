-- CreateTable
CREATE TABLE "seller_bonuses" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "seller_bonuses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "seller_bonuses_month_seller_id_key" ON "seller_bonuses"("month", "seller_id");
