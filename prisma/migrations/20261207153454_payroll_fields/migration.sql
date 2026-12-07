-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "bankAccountName" TEXT,
ADD COLUMN     "bankName" TEXT,
ADD COLUMN     "panNo" TEXT,
ADD COLUMN     "uanNo" TEXT;

-- AlterTable
ALTER TABLE "SalaryPayment" ADD COLUMN     "chequeRefDate" TIMESTAMP(3),
ADD COLUMN     "chequeRefNo" TEXT,
ADD COLUMN     "clDays" INTEGER,
ADD COLUMN     "currencyId" TEXT,
ADD COLUMN     "deductions" DECIMAL(12,2),
ADD COLUMN     "drCr" TEXT,
ADD COLUMN     "earnings" DECIMAL(12,2),
ADD COLUMN     "payName" TEXT,
ADD COLUMN     "paymentType" TEXT,
ADD COLUMN     "plDays" INTEGER,
ADD COLUMN     "salaryDate" TIMESTAMP(3),
ADD COLUMN     "slDays" INTEGER,
ADD COLUMN     "voucherNo" TEXT,
ADD COLUMN     "workingDays" INTEGER;

-- AddForeignKey
ALTER TABLE "SalaryPayment" ADD CONSTRAINT "SalaryPayment_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE SET NULL ON UPDATE CASCADE;
