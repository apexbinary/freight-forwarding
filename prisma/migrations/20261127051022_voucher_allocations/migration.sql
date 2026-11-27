-- CreateTable
CREATE TABLE "VoucherAllocation" (
    "id" TEXT NOT NULL,
    "paymentVoucherId" TEXT NOT NULL,
    "invoiceVoucherId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoucherAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VoucherAllocation_paymentVoucherId_invoiceVoucherId_key" ON "VoucherAllocation"("paymentVoucherId", "invoiceVoucherId");

-- AddForeignKey
ALTER TABLE "VoucherAllocation" ADD CONSTRAINT "VoucherAllocation_paymentVoucherId_fkey" FOREIGN KEY ("paymentVoucherId") REFERENCES "Voucher"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoucherAllocation" ADD CONSTRAINT "VoucherAllocation_invoiceVoucherId_fkey" FOREIGN KEY ("invoiceVoucherId") REFERENCES "Voucher"("id") ON DELETE CASCADE ON UPDATE CASCADE;
