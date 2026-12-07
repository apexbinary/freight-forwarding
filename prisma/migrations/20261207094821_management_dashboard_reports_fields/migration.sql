-- AlterEnum
ALTER TYPE "PartyType" ADD VALUE 'DELIVERY_AGENT';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "ata" TIMESTAMP(3),
ADD COLUMN     "claimDate" TIMESTAMP(3),
ADD COLUMN     "doDate" TIMESTAMP(3),
ADD COLUMN     "operationsRemarks" TEXT,
ADD COLUMN     "proofOfDelivery" TEXT,
ADD COLUMN     "vehicleNumber" TEXT;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "creditDays" INTEGER,
ADD COLUMN     "creditLimit" DECIMAL(14,2);
