-- CreateEnum
CREATE TYPE "ContainerLeaseOwnType" AS ENUM ('LEASE', 'OWN');

-- CreateTable
CREATE TABLE "ActivityMaster" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT DEFAULT 'Container',
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "department" TEXT,
    "remarks" TEXT,
    "organizationId" TEXT,
    "previousActivityId" TEXT,
    "nextActivityId" TEXT,

    CONSTRAINT "ActivityMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContainerInventory" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "containerNo" TEXT NOT NULL,
    "containerTypeId" TEXT NOT NULL,
    "containerStatus" TEXT NOT NULL,
    "leaseOwnType" "ContainerLeaseOwnType" NOT NULL DEFAULT 'LEASE',
    "leaseOrganizationId" TEXT,
    "purchaseDate" TIMESTAMP(3),
    "onHireDate" TIMESTAMP(3),
    "onHireLocation" TEXT,
    "offHireDate" TIMESTAMP(3),
    "offHireLocation" TEXT,
    "leaseAmount" DECIMAL(12,2),
    "currencyId" TEXT,
    "stickerCompleted" BOOLEAN NOT NULL DEFAULT false,
    "tareWeightKg" DECIMAL(10,2),
    "remarks" TEXT,

    CONSTRAINT "ContainerInventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageSlab" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "branchId" TEXT,
    "department" TEXT,
    "organizationId" TEXT,
    "effectiveDate" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "chargeMasterId" TEXT NOT NULL,
    "unit" TEXT,
    "containerUnit" TEXT,
    "saleCurrencyId" TEXT,
    "fromDay" INTEGER,
    "toDay" INTEGER,
    "saleRate" DECIMAL(12,2),
    "saleMinimum" DECIMAL(12,2),
    "isRateFromBeginning" BOOLEAN NOT NULL DEFAULT false,
    "isStoragePerDay" BOOLEAN NOT NULL DEFAULT false,
    "hsnType" TEXT,
    "breakdownType" TEXT,
    "volume" DECIMAL(12,2),
    "grossWeightTons" DECIMAL(12,2),
    "remarks" TEXT,

    CONSTRAINT "StorageSlab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesCallActivity" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "returnValue" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SalesCallActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortClauseMap" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "clauseId" TEXT NOT NULL,
    "portId" TEXT NOT NULL,
    "remarks" TEXT,

    CONSTRAINT "PortClauseMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bookmark" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "tags" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bookmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackingUser" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "userName" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "firstName" TEXT,
    "middleName" TEXT,
    "lastName" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "website" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "homePageNo" TEXT,
    "aboutUser" TEXT,

    CONSTRAINT "TrackingUser_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ActivityMaster_companyId_code_key" ON "ActivityMaster"("companyId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "ContainerInventory_companyId_containerNo_key" ON "ContainerInventory"("companyId", "containerNo");

-- CreateIndex
CREATE UNIQUE INDEX "PortClauseMap_companyId_clauseId_portId_key" ON "PortClauseMap"("companyId", "clauseId", "portId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackingUser_companyId_userName_key" ON "TrackingUser"("companyId", "userName");

-- AddForeignKey
ALTER TABLE "ActivityMaster" ADD CONSTRAINT "ActivityMaster_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityMaster" ADD CONSTRAINT "ActivityMaster_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityMaster" ADD CONSTRAINT "ActivityMaster_previousActivityId_fkey" FOREIGN KEY ("previousActivityId") REFERENCES "ActivityMaster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityMaster" ADD CONSTRAINT "ActivityMaster_nextActivityId_fkey" FOREIGN KEY ("nextActivityId") REFERENCES "ActivityMaster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContainerInventory" ADD CONSTRAINT "ContainerInventory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContainerInventory" ADD CONSTRAINT "ContainerInventory_containerTypeId_fkey" FOREIGN KEY ("containerTypeId") REFERENCES "ContainerType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContainerInventory" ADD CONSTRAINT "ContainerInventory_leaseOrganizationId_fkey" FOREIGN KEY ("leaseOrganizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContainerInventory" ADD CONSTRAINT "ContainerInventory_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageSlab" ADD CONSTRAINT "StorageSlab_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageSlab" ADD CONSTRAINT "StorageSlab_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageSlab" ADD CONSTRAINT "StorageSlab_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageSlab" ADD CONSTRAINT "StorageSlab_chargeMasterId_fkey" FOREIGN KEY ("chargeMasterId") REFERENCES "ChargeMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageSlab" ADD CONSTRAINT "StorageSlab_saleCurrencyId_fkey" FOREIGN KEY ("saleCurrencyId") REFERENCES "Currency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesCallActivity" ADD CONSTRAINT "SalesCallActivity_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortClauseMap" ADD CONSTRAINT "PortClauseMap_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortClauseMap" ADD CONSTRAINT "PortClauseMap_clauseId_fkey" FOREIGN KEY ("clauseId") REFERENCES "ClauseMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortClauseMap" ADD CONSTRAINT "PortClauseMap_portId_fkey" FOREIGN KEY ("portId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackingUser" ADD CONSTRAINT "TrackingUser_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
