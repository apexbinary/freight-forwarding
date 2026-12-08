-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "chargeableUnit" TEXT,
ADD COLUMN     "clientAddressId" TEXT,
ADD COLUMN     "commodityDescription" TEXT,
ADD COLUMN     "flightName" TEXT,
ADD COLUMN     "flightNo" TEXT,
ADD COLUMN     "grossWeight" DECIMAL(12,2),
ADD COLUMN     "grossWeightUnit" TEXT DEFAULT 'KGS',
ADD COLUMN     "hsCode" TEXT,
ADD COLUMN     "networkName" TEXT,
ADD COLUMN     "plannedContainerTypeId" TEXT,
ADD COLUMN     "plannedNoOfContainers" INTEGER,
ADD COLUMN     "plannedPcs" INTEGER,
ADD COLUMN     "volume" DECIMAL(12,3),
ADD COLUMN     "volumeWeight" DECIMAL(12,2),
ADD COLUMN     "volumeWeightUnit" TEXT DEFAULT 'CBM';

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_clientAddressId_fkey" FOREIGN KEY ("clientAddressId") REFERENCES "OrganizationAddress"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_plannedContainerTypeId_fkey" FOREIGN KEY ("plannedContainerTypeId") REFERENCES "ContainerType"("id") ON DELETE SET NULL ON UPDATE CASCADE;
