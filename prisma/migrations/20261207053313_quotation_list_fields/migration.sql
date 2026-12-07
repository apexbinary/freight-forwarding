-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PartyType" ADD VALUE 'ORIGIN_AGENT';
ALTER TYPE "PartyType" ADD VALUE 'DESTINATION_AGENT';

-- AlterTable
ALTER TABLE "Quotation" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "latestComment" TEXT;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
