-- AlterTable
ALTER TABLE "Voucher" ADD COLUMN     "chequeRefDate" TIMESTAMP(3),
ADD COLUMN     "chequeRefNo" TEXT,
ADD COLUMN     "coaId" TEXT,
ADD COLUMN     "controllingBranchId" TEXT,
ADD COLUMN     "fcyAmount" DECIMAL(14,2),
ADD COLUMN     "irnNo" TEXT,
ADD COLUMN     "paymentMode" TEXT,
ADD COLUMN     "period" TEXT,
ADD COLUMN     "receivedFromPaidTo" TEXT,
ADD COLUMN     "refDate" TIMESTAMP(3),
ADD COLUMN     "refNo" TEXT,
ADD COLUMN     "reversalNote" TEXT,
ADD COLUMN     "updatedById" TEXT,
ADD COLUMN     "vatInvoiceDate" TIMESTAMP(3),
ADD COLUMN     "vatInvoiceNo" TEXT;

-- AddForeignKey
ALTER TABLE "Voucher" ADD CONSTRAINT "Voucher_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Voucher" ADD CONSTRAINT "Voucher_controllingBranchId_fkey" FOREIGN KEY ("controllingBranchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Voucher" ADD CONSTRAINT "Voucher_coaId_fkey" FOREIGN KEY ("coaId") REFERENCES "ChartOfAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
