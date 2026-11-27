-- CreateEnum
CREATE TYPE "Department" AS ENUM ('AIR_EXPORT', 'AIR_IMPORT', 'LCL_EXPORT', 'LCL_IMPORT', 'SEA_EXPORT_FCL', 'SEA_IMPORT_FCL', 'TRANSPORTATION');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('PENDING', 'APPROVED', 'BUDGETARY', 'CONFIRMED', 'FLOATED');

-- CreateEnum
CREATE TYPE "BlStatus" AS ENUM ('CREATED', 'DRAFT', 'ORIGINAL', 'NON_NEGOTIABLE', 'EXPRESS', 'SURRENDERED', 'SEAWAY_BL', 'RECEIVED_FOR_SHIPMENT', 'TELEX', 'COPY', 'RECEIVED_ORIGINAL_AT_DESTINATION');

-- CreateEnum
CREATE TYPE "OperationalStatus" AS ENUM ('OPENED', 'VALIDATED', 'ACTIVITY_COMPLETED', 'CLOSED', 'RE_OPENED', 'EXIT', 'CUSTOMS', 'ON_RAIL', 'DISCHARGED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'PICK_UP', 'VAT_INSPECTION', 'MOFAIC');

-- CreateEnum
CREATE TYPE "PartyType" AS ENUM ('CLIENT', 'SHIPPER', 'CONSIGNEE', 'NOTIFY1', 'NOTIFY2', 'AGENT', 'CHA', 'TRANSPORTER', 'CARRIER', 'OTHER');

-- CreateEnum
CREATE TYPE "QuotationStatus" AS ENUM ('CREATED', 'CONFIRMED');

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "department" "Department" NOT NULL,
    "enquiryNo" TEXT NOT NULL,
    "enquiryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "enquiryStatus" "EnquiryStatus" NOT NULL DEFAULT 'PENDING',
    "clientOrgId" TEXT NOT NULL,
    "porId" TEXT,
    "polId" TEXT,
    "podId" TEXT,
    "pofId" TEXT,
    "placeOfDeliveryId" TEXT,
    "incoTerm" TEXT,
    "serviceType" TEXT,
    "carrierOrgId" TEXT,
    "vesselId" TEXT,
    "voyageId" TEXT,
    "etd" TIMESTAMP(3),
    "eta" TIMESTAMP(3),
    "shipmentNo" TEXT,
    "shipmentDate" TIMESTAMP(3),
    "shipmentStatus" TEXT,
    "blStatus" "BlStatus",
    "hblNo" TEXT,
    "hblDate" TIMESTAMP(3),
    "jobNo" TEXT,
    "jobDate" TIMESTAMP(3),
    "jobStatus" TEXT,
    "operationalStatus" "OperationalStatus",
    "mblNo" TEXT,
    "mblDate" TIMESTAMP(3),
    "parentBookingId" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingParty" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "type" "PartyType" NOT NULL,
    "orgId" TEXT NOT NULL,

    CONSTRAINT "BookingParty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingContainer" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "containerTypeId" TEXT,
    "containerNo" TEXT,
    "sealNo" TEXT,
    "pcs" INTEGER,
    "grossWeight" DECIMAL(12,2),
    "volume" DECIMAL(12,3),
    "commodityId" TEXT,
    "isActual" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "BookingContainer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingCharge" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "chargeMasterId" TEXT NOT NULL,
    "currencyId" TEXT NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL DEFAULT 1,
    "saleRate" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "costRate" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "BookingCharge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quotation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "quoteNo" TEXT NOT NULL,
    "quoteDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "QuotationStatus" NOT NULL DEFAULT 'CREATED',
    "validFrom" TIMESTAMP(3),
    "validTo" TIMESTAMP(3),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quotation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Booking_companyId_enquiryNo_key" ON "Booking"("companyId", "enquiryNo");

-- CreateIndex
CREATE UNIQUE INDEX "BookingParty_bookingId_type_orgId_key" ON "BookingParty"("bookingId", "type", "orgId");

-- CreateIndex
CREATE UNIQUE INDEX "Quotation_companyId_quoteNo_key" ON "Quotation"("companyId", "quoteNo");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_clientOrgId_fkey" FOREIGN KEY ("clientOrgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_carrierOrgId_fkey" FOREIGN KEY ("carrierOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_porId_fkey" FOREIGN KEY ("porId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_polId_fkey" FOREIGN KEY ("polId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_podId_fkey" FOREIGN KEY ("podId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_pofId_fkey" FOREIGN KEY ("pofId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_placeOfDeliveryId_fkey" FOREIGN KEY ("placeOfDeliveryId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_vesselId_fkey" FOREIGN KEY ("vesselId") REFERENCES "Vessel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_voyageId_fkey" FOREIGN KEY ("voyageId") REFERENCES "Voyage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_parentBookingId_fkey" FOREIGN KEY ("parentBookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingParty" ADD CONSTRAINT "BookingParty_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingParty" ADD CONSTRAINT "BookingParty_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingContainer" ADD CONSTRAINT "BookingContainer_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingContainer" ADD CONSTRAINT "BookingContainer_containerTypeId_fkey" FOREIGN KEY ("containerTypeId") REFERENCES "ContainerType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingContainer" ADD CONSTRAINT "BookingContainer_commodityId_fkey" FOREIGN KEY ("commodityId") REFERENCES "Commodity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingCharge" ADD CONSTRAINT "BookingCharge_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingCharge" ADD CONSTRAINT "BookingCharge_chargeMasterId_fkey" FOREIGN KEY ("chargeMasterId") REFERENCES "ChargeMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingCharge" ADD CONSTRAINT "BookingCharge_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
