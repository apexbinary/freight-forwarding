-- CreateEnum
CREATE TYPE "BackupRequestStatus" AS ENUM ('STUBBED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AiExtractionKind" ADD VALUE 'VENDOR_QUOTE_COMPARE';
ALTER TYPE "AiExtractionKind" ADD VALUE 'VISITING_CARD';

-- DropForeignKey
ALTER TABLE "AiExtractionJob" DROP CONSTRAINT "AiExtractionJob_bookingId_fkey";

-- AlterTable
ALTER TABLE "AiExtractionJob" ADD COLUMN     "organizationId" TEXT,
ALTER COLUMN "bookingId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "accruedGratuity" DECIMAL(12,2),
ADD COLUMN     "accruedLeaveDays" INTEGER,
ADD COLUMN     "accruedLeaveSalary" DECIMAL(12,2),
ADD COLUMN     "allowance" DECIMAL(12,2),
ADD COLUMN     "basicSalary" DECIMAL(12,2),
ADD COLUMN     "leaveSalaryPaidUpto" TIMESTAMP(3),
ADD COLUMN     "totalSalary" DECIMAL(12,2);

-- AlterTable
ALTER TABLE "SalaryPayment" ADD COLUMN     "category" TEXT,
ADD COLUMN     "divisionId" TEXT,
ADD COLUMN     "exRate" DECIMAL(10,4),
ADD COLUMN     "narration" TEXT,
ADD COLUMN     "period" TEXT;

-- CreateTable
CREATE TABLE "BackupRequest" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "categories" TEXT[],
    "status" "BackupRequestStatus" NOT NULL DEFAULT 'STUBBED',
    "requestedById" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BackupRequest_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SalaryPayment" ADD CONSTRAINT "SalaryPayment_divisionId_fkey" FOREIGN KEY ("divisionId") REFERENCES "Division"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiExtractionJob" ADD CONSTRAINT "AiExtractionJob_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiExtractionJob" ADD CONSTRAINT "AiExtractionJob_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BackupRequest" ADD CONSTRAINT "BackupRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BackupRequest" ADD CONSTRAINT "BackupRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
