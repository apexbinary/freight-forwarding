-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "salesPersonId" TEXT;

-- CreateTable
CREATE TABLE "SalesCallSheet" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "salesPersonId" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "salesPersonRemarks" TEXT NOT NULL,
    "clientOrgId" TEXT,
    "territoryArea" TEXT,
    "clientCategoryPotential" TEXT,
    "clientProfileBusiness" TEXT,
    "latitude" DECIMAL(10,6),
    "longitude" DECIMAL(10,6),
    "callDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "contactName" TEXT,
    "contactNo" TEXT,
    "address" TEXT,
    "emailTo" TEXT,
    "emailCc" TEXT,
    "services" TEXT[],
    "planType" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "grade" TEXT,
    "followup" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesCallSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesLead" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "emailTo" TEXT NOT NULL,
    "salespersonEmail" TEXT NOT NULL,
    "address" TEXT,
    "emailCc" TEXT,
    "website" TEXT,
    "contactNo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Enquiry',
    "followupDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remarks" TEXT,
    "services" TEXT[],
    "countryId" TEXT,
    "contactPersonName" TEXT,
    "action" TEXT,
    "color" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesLead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientRequest" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "type" TEXT,
    "category" TEXT,
    "port" TEXT,
    "website" TEXT,
    "vendorCode" TEXT,
    "remarks" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateCharge" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "rateType" TEXT NOT NULL DEFAULT 'General',
    "saleCost" TEXT NOT NULL DEFAULT 'Sale',
    "ownerOrgId" TEXT NOT NULL DEFAULT 'ALL',
    "clientOrgId" TEXT NOT NULL DEFAULT 'ALL',
    "carrierOrgId" TEXT NOT NULL DEFAULT 'ALL',
    "tariffMode" TEXT NOT NULL DEFAULT 'General',
    "ofdType" TEXT NOT NULL DEFAULT 'Origin',
    "chargeDescriptionId" TEXT NOT NULL,
    "rate" TEXT DEFAULT 'ALL',
    "origin" TEXT,
    "destination" TEXT NOT NULL DEFAULT 'ALL',
    "routingPort" TEXT,
    "transhipmentPort" TEXT,
    "currencyId" TEXT NOT NULL,
    "prepaidCollect" TEXT NOT NULL DEFAULT 'Prepaid',
    "currencyRate" DECIMAL(14,6),
    "quantity" DECIMAL(14,3),
    "quantityAmount" DECIMAL(14,2),
    "currencyAmount" DECIMAL(14,2),
    "localAmount" DECIMAL(14,2),
    "drCr" TEXT NOT NULL DEFAULT 'Cr',
    "minimum" DECIMAL(14,2),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateCharge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesBudget" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "salesmanId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "frequency" TEXT NOT NULL DEFAULT 'Weekly',
    "department" "Department",
    "regionId" TEXT,
    "porId" TEXT,
    "pofId" TEXT,
    "carrierOrgId" TEXT,
    "clientOrgId" TEXT,
    "noOfShipment" INTEGER,
    "noOf20" INTEGER,
    "noOf40" INTEGER,
    "noOfTeu" INTEGER,
    "volume" DECIMAL(14,3),
    "weight" DECIMAL(14,2),
    "saleLocalAmount" DECIMAL(14,2),
    "costLocalAmount" DECIMAL(14,2),
    "gpLocalAmount" DECIMAL(14,2),
    "saleUsdAmount" DECIMAL(14,2),
    "costUsdAmount" DECIMAL(14,2),
    "gpUsdAmount" DECIMAL(14,2),
    "remarks" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesBudget_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClientRequest_companyId_code_key" ON "ClientRequest"("companyId", "code");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_salesPersonId_fkey" FOREIGN KEY ("salesPersonId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesCallSheet" ADD CONSTRAINT "SalesCallSheet_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesCallSheet" ADD CONSTRAINT "SalesCallSheet_salesPersonId_fkey" FOREIGN KEY ("salesPersonId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesCallSheet" ADD CONSTRAINT "SalesCallSheet_clientOrgId_fkey" FOREIGN KEY ("clientOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesCallSheet" ADD CONSTRAINT "SalesCallSheet_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesLead" ADD CONSTRAINT "SalesLead_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesLead" ADD CONSTRAINT "SalesLead_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Country"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesLead" ADD CONSTRAINT "SalesLead_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientRequest" ADD CONSTRAINT "ClientRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientRequest" ADD CONSTRAINT "ClientRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RateCharge" ADD CONSTRAINT "RateCharge_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RateCharge" ADD CONSTRAINT "RateCharge_chargeDescriptionId_fkey" FOREIGN KEY ("chargeDescriptionId") REFERENCES "ChargeMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RateCharge" ADD CONSTRAINT "RateCharge_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RateCharge" ADD CONSTRAINT "RateCharge_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_salesmanId_fkey" FOREIGN KEY ("salesmanId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_porId_fkey" FOREIGN KEY ("porId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_pofId_fkey" FOREIGN KEY ("pofId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_carrierOrgId_fkey" FOREIGN KEY ("carrierOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_clientOrgId_fkey" FOREIGN KEY ("clientOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesBudget" ADD CONSTRAINT "SalesBudget_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
