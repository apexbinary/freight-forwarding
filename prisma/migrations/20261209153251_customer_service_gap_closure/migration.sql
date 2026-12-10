-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "EnquiryStatus" ADD VALUE 'CREATED';
ALTER TYPE "EnquiryStatus" ADD VALUE 'DRAFT';
ALTER TYPE "EnquiryStatus" ADD VALUE 'VERIFIED';
ALTER TYPE "EnquiryStatus" ADD VALUE 'SENT_FOR_REVIEW';
ALTER TYPE "EnquiryStatus" ADD VALUE 'FOLLOW_UP_1';
ALTER TYPE "EnquiryStatus" ADD VALUE 'FOLLOW_UP_2';
ALTER TYPE "EnquiryStatus" ADD VALUE 'FOLLOW_UP_3';
ALTER TYPE "EnquiryStatus" ADD VALUE 'CANCELLED';
ALTER TYPE "EnquiryStatus" ADD VALUE 'LOST';
ALTER TYPE "EnquiryStatus" ADD VALUE 'NO_RESPONSE';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PartyType" ADD VALUE 'DOCUMENT_AGENT';
ALTER TYPE "PartyType" ADD VALUE 'CO_LOADER';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "deliveredDate" TIMESTAMP(3),
ADD COLUMN     "doValidUpto" TIMESTAMP(3),
ADD COLUMN     "freeTimeCargo" TEXT,
ADD COLUMN     "handlingPerson" TEXT,
ADD COLUMN     "haz" BOOLEAN DEFAULT false,
ADD COLUMN     "hazType" TEXT,
ADD COLUMN     "isFoc" BOOLEAN DEFAULT false,
ADD COLUMN     "isLocalClient" BOOLEAN DEFAULT false,
ADD COLUMN     "lotNo" TEXT,
ADD COLUMN     "marksNo" TEXT,
ADD COLUMN     "roroBrand" TEXT,
ADD COLUMN     "roroChasisNo" TEXT,
ADD COLUMN     "roroModel" TEXT,
ADD COLUMN     "terminal" TEXT;

-- CreateTable
CREATE TABLE "SailingSchedule" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "vesselId" TEXT,
    "voyageNo" TEXT,
    "carrierOrgId" TEXT,
    "carrierRefNo" TEXT,
    "transitTime" TEXT DEFAULT 'Ex 6 (in Days)',
    "categoryFcl" BOOLEAN NOT NULL DEFAULT false,
    "categoryLcl" BOOLEAN NOT NULL DEFAULT false,
    "categoryCoload" BOOLEAN NOT NULL DEFAULT false,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "remarks" TEXT,
    "isPublishWeb" BOOLEAN NOT NULL DEFAULT false,
    "polId" TEXT,
    "polEta" TIMESTAMP(3),
    "polEtd" TIMESTAMP(3),
    "cutoff" TIMESTAMP(3),
    "podId" TEXT,
    "podEta" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SailingSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DockSchedule" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "scheduleTime" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "vehicleNo" TEXT,
    "truckType" TEXT,
    "containerNo" TEXT,
    "refNo" TEXT,
    "clientOrgId" TEXT,
    "allocatedDock" TEXT,
    "loadingUnloadingType" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DockSchedule_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SailingSchedule" ADD CONSTRAINT "SailingSchedule_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SailingSchedule" ADD CONSTRAINT "SailingSchedule_vesselId_fkey" FOREIGN KEY ("vesselId") REFERENCES "Vessel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SailingSchedule" ADD CONSTRAINT "SailingSchedule_carrierOrgId_fkey" FOREIGN KEY ("carrierOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SailingSchedule" ADD CONSTRAINT "SailingSchedule_polId_fkey" FOREIGN KEY ("polId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SailingSchedule" ADD CONSTRAINT "SailingSchedule_podId_fkey" FOREIGN KEY ("podId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DockSchedule" ADD CONSTRAINT "DockSchedule_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DockSchedule" ADD CONSTRAINT "DockSchedule_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DockSchedule" ADD CONSTRAINT "DockSchedule_clientOrgId_fkey" FOREIGN KEY ("clientOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
