-- AlterEnum
BEGIN;
CREATE TYPE "OrgCategory_new" AS ENUM ('AGENT', 'AIRLINE', 'BANK', 'BROKER', 'BUYER', 'CARRIER', 'CARRIER_AGENT', 'CFS', 'CLEARING_AGENT', 'CLIENT', 'CO_LOADER', 'CONSIGNEE', 'CONSOLIDATOR', 'DELIVER_TO', 'DELIVERY_AGENT', 'EMPLOYEE', 'FORWARDER', 'INTERBRANCH', 'NOTIFY1', 'NOTIFY2', 'ORIGIN_AGENT', 'OTHERS', 'PRINCIPAL', 'SHIPPER', 'SUPPLIER', 'TRANSPORTER', 'WAREHOUSE', 'WMS_CUSTOMER');
ALTER TABLE "OrganizationCategory" ALTER COLUMN "category" TYPE "OrgCategory_new" USING ("category"::text::"OrgCategory_new");
ALTER TYPE "OrgCategory" RENAME TO "OrgCategory_old";
ALTER TYPE "OrgCategory_new" RENAME TO "OrgCategory";
DROP TYPE "public"."OrgCategory_old";
COMMIT;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "airlineNumber" TEXT,
ADD COLUMN     "blacklistedDate" TIMESTAMP(3),
ADD COLUMN     "blacklistedReason" TEXT,
ADD COLUMN     "branchId" TEXT,
ADD COLUMN     "isKycRequired" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isSpecialZone" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isTaxExempted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "kycCompletedDate" TIMESTAMP(3),
ADD COLUMN     "kycValidUpto" TIMESTAMP(3),
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "nameLocal" TEXT,
ADD COLUMN     "organizationGroupId" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "taxRecipientType" TEXT,
ADD COLUMN     "taxpayerType" TEXT,
ADD COLUMN     "trackingLink" TEXT,
ADD COLUMN     "vendorCode" TEXT;

-- AddForeignKey
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_portId_fkey" FOREIGN KEY ("portId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_organizationGroupId_fkey" FOREIGN KEY ("organizationGroupId") REFERENCES "OrganizationGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

