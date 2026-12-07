-- CreateTable
CREATE TABLE "OnlineTariff" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "branchId" TEXT,
    "department" "Department",
    "orgId" TEXT,
    "lineNo" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "description" TEXT,
    "ofd" TEXT,
    "incoTerm" TEXT,
    "unit" TEXT,
    "qtyFrom" DECIMAL(12,2),
    "qtyTo" DECIMAL(12,2),
    "originId" TEXT,
    "destinationId" TEXT,
    "sale" DECIMAL(14,2),
    "saleMin" DECIMAL(14,2),
    "saleMax" DECIMAL(14,2),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OnlineTariff_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "OnlineTariff" ADD CONSTRAINT "OnlineTariff_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnlineTariff" ADD CONSTRAINT "OnlineTariff_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnlineTariff" ADD CONSTRAINT "OnlineTariff_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnlineTariff" ADD CONSTRAINT "OnlineTariff_originId_fkey" FOREIGN KEY ("originId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnlineTariff" ADD CONSTRAINT "OnlineTariff_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;
