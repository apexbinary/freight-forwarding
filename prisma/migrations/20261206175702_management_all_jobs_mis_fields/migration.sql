-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OperationalStatus" ADD VALUE 'REFUND_OF_DEPOSIT';
ALTER TYPE "OperationalStatus" ADD VALUE 'NON_REMITTANCE_CLAIM';
ALTER TYPE "OperationalStatus" ADD VALUE 'ON_HAND';
ALTER TYPE "OperationalStatus" ADD VALUE 'BOOKING_CREATED';
ALTER TYPE "OperationalStatus" ADD VALUE 'BOOKING_CONFIRMED';
ALTER TYPE "OperationalStatus" ADD VALUE 'SHIPMENT_GATE_OUT';
ALTER TYPE "OperationalStatus" ADD VALUE 'CARGO_LOADED';
ALTER TYPE "OperationalStatus" ADD VALUE 'CUSTOMS_UNDER_PROCESS';
ALTER TYPE "OperationalStatus" ADD VALUE 'CUSTOMS_COMPLETED';
ALTER TYPE "OperationalStatus" ADD VALUE 'SHIPMENT_GATE_IN';
ALTER TYPE "OperationalStatus" ADD VALUE 'SHIPMENT_LOAD_LISTED';
ALTER TYPE "OperationalStatus" ADD VALUE 'SHIPMENT_ONBOARD';
ALTER TYPE "OperationalStatus" ADD VALUE 'VSL_FLGHT_DEPARTED';
ALTER TYPE "OperationalStatus" ADD VALUE 'VSL_FLGHT_ARRIVED';
ALTER TYPE "OperationalStatus" ADD VALUE 'INITIATED';
ALTER TYPE "OperationalStatus" ADD VALUE 'DO_REQUESTED';
ALTER TYPE "OperationalStatus" ADD VALUE 'DO_RECEIVED';
ALTER TYPE "OperationalStatus" ADD VALUE 'DECLARATION_UNDER_PROCESS';
ALTER TYPE "OperationalStatus" ADD VALUE 'UNDER_INSPECTION';
ALTER TYPE "OperationalStatus" ADD VALUE 'CUSTOM_CLEARED';
ALTER TYPE "OperationalStatus" ADD VALUE 'DELIVERY_SCHEDULED';
ALTER TYPE "OperationalStatus" ADD VALUE 'MOFAIC_PENDING';
ALTER TYPE "OperationalStatus" ADD VALUE 'JOB_COMPLETED';
ALTER TYPE "OperationalStatus" ADD VALUE 'ESCALATED_TO_ACCOUNTS';
ALTER TYPE "OperationalStatus" ADD VALUE 'DOCS_PENDING';
ALTER TYPE "OperationalStatus" ADD VALUE 'SHIPMENT_PICKED_UP';
ALTER TYPE "OperationalStatus" ADD VALUE 'SHIPMENT_IN_TRANSIT';
ALTER TYPE "OperationalStatus" ADD VALUE 'ON_DUTY_PAYMENT';
ALTER TYPE "OperationalStatus" ADD VALUE 'BAYAN_BOOKED';
ALTER TYPE "OperationalStatus" ADD VALUE 'NOT_DISCHARGED';
ALTER TYPE "OperationalStatus" ADD VALUE 'ON_INSPECTION';
ALTER TYPE "OperationalStatus" ADD VALUE 'ON_SEALBACK';
ALTER TYPE "OperationalStatus" ADD VALUE 'WAITING_FOR_DISCHARGE';
ALTER TYPE "OperationalStatus" ADD VALUE 'VESSEL_SAILED';
ALTER TYPE "OperationalStatus" ADD VALUE 'ON_DEMURRAGE';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "aesFilingDate" TIMESTAMP(3),
ADD COLUMN     "carrierAgentOrgId" TEXT,
ADD COLUMN     "carrierBookingDate" TIMESTAMP(3),
ADD COLUMN     "carrierBookingNo" TEXT,
ADD COLUMN     "clientStatus" TEXT,
ADD COLUMN     "customerService" TEXT,
ADD COLUMN     "declarationNo" TEXT,
ADD COLUMN     "documentRefNo" TEXT,
ADD COLUMN     "documentationCutoffDate" TIMESTAMP(3),
ADD COLUMN     "firstReceivingDate" TIMESTAMP(3),
ADD COLUMN     "freightTerms" TEXT,
ADD COLUMN     "internalRemarks" TEXT,
ADD COLUMN     "jobCloseRemark" TEXT,
ADD COLUMN     "operation" TEXT,
ADD COLUMN     "portCutoffDate" TIMESTAMP(3),
ADD COLUMN     "pricingCoordinatorId" TEXT,
ADD COLUMN     "routed" TEXT,
ADD COLUMN     "routedBy" TEXT;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_pricingCoordinatorId_fkey" FOREIGN KEY ("pricingCoordinatorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_carrierAgentOrgId_fkey" FOREIGN KEY ("carrierAgentOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
