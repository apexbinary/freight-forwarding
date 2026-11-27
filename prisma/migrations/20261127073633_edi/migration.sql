-- CreateTable
CREATE TABLE "ContainerEdiData" (
    "id" TEXT NOT NULL,
    "bookingContainerId" TEXT NOT NULL,
    "vesselVisit" TEXT,
    "outboundVesselVisit" TEXT,
    "operatorCode" TEXT,
    "shippingStatusCode" TEXT,
    "loadStatus" TEXT,
    "vesselBayLocation" TEXT,
    "cfsOperator" TEXT,
    "transitCode" TEXT,
    "departureMode" TEXT,
    "declaredSealNumber1" TEXT,
    "declaredSealNumber2" TEXT,
    "declaredSealNumber3" TEXT,
    "temp" TEXT,
    "tempUom" TEXT,
    "imcoClass" TEXT,
    "vgm" DECIMAL(12,2),
    "vgmDate" TIMESTAMP(3),
    "vgmParty" TEXT,
    "bookingNo" TEXT,
    "boxAgentName" TEXT,
    "railOperatorCode" TEXT,
    "extensionData" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContainerEdiData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EdiFormat" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "EdiFormat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EdiExport" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "ediFormatId" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "generatedById" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remarks" TEXT,

    CONSTRAINT "EdiExport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContainerEdiData_bookingContainerId_key" ON "ContainerEdiData"("bookingContainerId");

-- CreateIndex
CREATE UNIQUE INDEX "EdiFormat_companyId_code_key" ON "EdiFormat"("companyId", "code");

-- AddForeignKey
ALTER TABLE "ContainerEdiData" ADD CONSTRAINT "ContainerEdiData_bookingContainerId_fkey" FOREIGN KEY ("bookingContainerId") REFERENCES "BookingContainer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdiFormat" ADD CONSTRAINT "EdiFormat_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdiExport" ADD CONSTRAINT "EdiExport_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdiExport" ADD CONSTRAINT "EdiExport_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdiExport" ADD CONSTRAINT "EdiExport_ediFormatId_fkey" FOREIGN KEY ("ediFormatId") REFERENCES "EdiFormat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EdiExport" ADD CONSTRAINT "EdiExport_generatedById_fkey" FOREIGN KEY ("generatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
