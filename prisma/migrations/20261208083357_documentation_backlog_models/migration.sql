-- CreateEnum
CREATE TYPE "PaymentRequestStatus" AS ENUM ('WAITING_APPROVAL', 'VOUCHER_GENERATED', 'VOUCHER_NOT_GENERATED');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "boeType" TEXT,
ADD COLUMN     "doNo" TEXT,
ADD COLUMN     "doStatus" TEXT;

-- CreateTable
CREATE TABLE "ChargeTemplate" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "branchId" TEXT,
    "name" TEXT NOT NULL,
    "clientOrgId" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "ChargeTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChargeTemplateLine" (
    "id" TEXT NOT NULL,
    "chargeTemplateId" TEXT NOT NULL,
    "chargeMasterId" TEXT NOT NULL,
    "currencyId" TEXT NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL DEFAULT 1,
    "saleRate" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "costRate" DECIMAL(14,2) NOT NULL DEFAULT 0,

    CONSTRAINT "ChargeTemplateLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TruckPosition" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "truckNo" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TruckPosition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentRequest" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "bookingId" TEXT,
    "requestNo" TEXT NOT NULL,
    "status" "PaymentRequestStatus" NOT NULL DEFAULT 'WAITING_APPROVAL',
    "amount" DECIMAL(14,2) NOT NULL,
    "currencyId" TEXT NOT NULL,
    "narration" TEXT,
    "voucherId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRequest_companyId_requestNo_key" ON "PaymentRequest"("companyId", "requestNo");

-- AddForeignKey
ALTER TABLE "ChargeTemplate" ADD CONSTRAINT "ChargeTemplate_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeTemplate" ADD CONSTRAINT "ChargeTemplate_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeTemplate" ADD CONSTRAINT "ChargeTemplate_clientOrgId_fkey" FOREIGN KEY ("clientOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeTemplateLine" ADD CONSTRAINT "ChargeTemplateLine_chargeTemplateId_fkey" FOREIGN KEY ("chargeTemplateId") REFERENCES "ChargeTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeTemplateLine" ADD CONSTRAINT "ChargeTemplateLine_chargeMasterId_fkey" FOREIGN KEY ("chargeMasterId") REFERENCES "ChargeMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeTemplateLine" ADD CONSTRAINT "ChargeTemplateLine_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TruckPosition" ADD CONSTRAINT "TruckPosition_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES "Voucher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
