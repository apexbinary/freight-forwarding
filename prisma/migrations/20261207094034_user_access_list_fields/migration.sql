-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canChangeBaseCompany" BOOLEAN DEFAULT false,
ADD COLUMN     "lastActivityAt" TIMESTAMP(3),
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "type" TEXT,
ADD COLUMN     "voucherRights" TEXT;
