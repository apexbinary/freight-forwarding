-- CreateTable
CREATE TABLE "BookingKpi" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "sendRoutingToAgent" TIMESTAMP(3),
    "loadingStuffingStatusFollowed" TIMESTAMP(3),
    "draftsReceivedFromAgent" TIMESTAMP(3),
    "draftSentToConsigneeForApproval" TIMESTAMP(3),
    "draftApprovalReceivedFromConsignee" TIMESTAMP(3),
    "draftConfirmedToAgent" TIMESTAMP(3),
    "checkVesselAtdSob" TIMESTAMP(3),
    "firstUpdateToConsignee" TIMESTAMP(3),
    "preAlertDocsReceivedWithInvoice" TIMESTAMP(3),
    "checkArrivalStatusWithLocalCarrier" TIMESTAMP(3),
    "secondUpdateToConsigneeWithObl" TIMESTAMP(3),
    "checkCfsNomination" TIMESTAMP(3),
    "checkIgmToBeFiledVia" TIMESTAMP(3),
    "fileIgm" TIMESTAMP(3),
    "checkHblMblTelexStatus" TIMESTAMP(3),
    "checkArrivalStatus" TIMESTAMP(3),
    "confirmAta" TIMESTAMP(3),
    "thirdUpdateToConsigneeWithIgm" TIMESTAMP(3),
    "getCarrierInvoiceForLocalCharges" TIMESTAMP(3),
    "generateInvoice" TIMESTAMP(3),
    "issueDoEndorsement" TIMESTAMP(3),
    "updateAgentForRelease" TIMESTAMP(3),
    "closeFile" TIMESTAMP(3),
    "otherRemarks" TEXT,
    "remarks" TEXT,

    CONSTRAINT "BookingKpi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingCustoms" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "manifestSent" BOOLEAN DEFAULT false,
    "atbOn" TIMESTAMP(3),
    "icdCarryInDate" TIMESTAMP(3),
    "wharfagePaidDate" TIMESTAMP(3),
    "customsReleaseDate" TIMESTAMP(3),
    "portChargesGeneratedOn" TIMESTAMP(3),
    "borderCrossingDate" TIMESTAMP(3),
    "bondValidationDate" TIMESTAMP(3),
    "chemicalPermitDg" BOOLEAN DEFAULT false,
    "portClerk" TEXT,
    "emptyContainerReturnDate" TIMESTAMP(3),
    "truckTrailerNo" TEXT,
    "tansadAssessedBy" TEXT,
    "assessmentNo" TEXT,
    "assessmentDate" TIMESTAMP(3),

    CONSTRAINT "BookingCustoms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShipmentDsr" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "customerRefNo" TEXT,
    "currentStatus" TEXT,
    "destinationText" TEXT,
    "borderPoint" TEXT,
    "invoiceNumber" TEXT,
    "totalPcs" INTEGER,
    "packageType" TEXT,
    "cargoDesc" TEXT,
    "weight" DECIMAL(12,2),
    "size" TEXT,
    "lineName" TEXT,
    "cargoAllocationReceivedDate" TIMESTAMP(3),
    "dischargeDate" TIMESTAMP(3),
    "freeDaysEndDate" TIMESTAMP(3),
    "releaseOrderDate" TIMESTAMP(3),
    "doReceivedDate" TIMESTAMP(3),
    "portChargesPaidDate" TIMESTAMP(3),
    "truckCardsReceivedDate" TIMESTAMP(3),
    "t1RefDate" TIMESTAMP(3),
    "loadingDate" TIMESTAMP(3),
    "finalDestinationArrivalDate" TIMESTAMP(3),
    "cargoOffloadedDate" TIMESTAMP(3),
    "truckTrailerNo" TEXT,
    "assessmentSentToClientDate" TIMESTAMP(3),
    "dutiesPaidDate" TIMESTAMP(3),
    "dutiesReflectedInSystemDate" TIMESTAMP(3),
    "tbsInvoiceReceivedDate" TIMESTAMP(3),
    "tbsPaymentReflectedDate" TIMESTAMP(3),
    "assessmentReceivedDate" TIMESTAMP(3),
    "cargoTerminal" TEXT,
    "deliveryNote" TEXT,
    "wharfageReceivedDate" TIMESTAMP(3),
    "wharfagePaidDate" TIMESTAMP(3),
    "shipmentType" TEXT,
    "declarationDate" TIMESTAMP(3),
    "stuffingCompletedDate" TIMESTAMP(3),
    "loadingPermissionReceivedDate" TIMESTAMP(3),
    "portChargesInvoiceRequestDate" TIMESTAMP(3),
    "portChargesInvoiceReceivedDate" TIMESTAMP(3),
    "physicalVerificationLocalDate" TIMESTAMP(3),
    "portChargesReceivedDate" TIMESTAMP(3),
    "bondCancellationDate" TIMESTAMP(3),
    "storingOrderRequestDate" TIMESTAMP(3),
    "storingOrderReceiveDate" TIMESTAMP(3),
    "demurrageInvoiceRequestDate" TIMESTAMP(3),
    "demurrageInvoicePaidDate" TIMESTAMP(3),
    "emptyContainerReturnedOffloadedDate" TIMESTAMP(3),
    "comments" TEXT,

    CONSTRAINT "ShipmentDsr_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BookingKpi_bookingId_key" ON "BookingKpi"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "BookingCustoms_bookingId_key" ON "BookingCustoms"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "ShipmentDsr_bookingId_key" ON "ShipmentDsr"("bookingId");

-- AddForeignKey
ALTER TABLE "BookingKpi" ADD CONSTRAINT "BookingKpi_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingCustoms" ADD CONSTRAINT "BookingCustoms_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShipmentDsr" ADD CONSTRAINT "ShipmentDsr_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
