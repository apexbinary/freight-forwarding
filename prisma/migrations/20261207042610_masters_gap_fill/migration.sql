-- AlterTable
ALTER TABLE "CategoryMaster" ADD COLUMN     "master" TEXT,
ADD COLUMN     "remarks" TEXT;

-- AlterTable
ALTER TABLE "City" ADD COLUMN     "code" TEXT,
ADD COLUMN     "districtCode" TEXT,
ADD COLUMN     "districtName" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "stateName" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "timeZone" TEXT;

-- AlterTable
ALTER TABLE "ClauseMaster" ADD COLUMN     "carrierOrgId" TEXT,
ADD COLUMN     "code" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "stampIdentifier" TEXT;

-- AlterTable
ALTER TABLE "Commodity" ADD COLUMN     "code" TEXT,
ADD COLUMN     "hasContainerVentilation" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isFlammable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isHazardous" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isPerishable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isTimber" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "nmfcClass" TEXT,
ADD COLUMN     "reeferMaxTemp" DECIMAL(6,2),
ADD COLUMN     "reeferMinTemp" DECIMAL(6,2),
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "type" TEXT DEFAULT 'Group';

-- AlterTable
ALTER TABLE "ContainerType" ADD COLUMN     "ediCode" TEXT,
ADD COLUMN     "grossWeightKg" DECIMAL(10,2),
ADD COLUMN     "grossWeightLb" DECIMAL(10,2),
ADD COLUMN     "interiorHeightM" DECIMAL(8,3),
ADD COLUMN     "interiorLengthM" DECIMAL(8,3),
ADD COLUMN     "interiorWidthM" DECIMAL(8,3),
ADD COLUMN     "isHighCube" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mpciIsoCode" TEXT,
ADD COLUMN     "payloadWeightKg" DECIMAL(10,2),
ADD COLUMN     "payloadWeightLb" DECIMAL(10,2),
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "size" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "tareWeightKg" DECIMAL(10,2),
ADD COLUMN     "tareWeightLb" DECIMAL(10,2),
ADD COLUMN     "typeCode" TEXT DEFAULT 'BOX',
ADD COLUMN     "volumeCbm" DECIMAL(10,3),
ADD COLUMN     "volumeCft" DECIMAL(10,3);

-- AlterTable
ALTER TABLE "Country" ADD COLUMN     "awbCurrencyId" TEXT,
ADD COLUMN     "dialingCode" TEXT,
ADD COLUMN     "isoUnM49Code" TEXT,
ADD COLUMN     "localCurrencyId" TEXT,
ADD COLUMN     "regionId" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "shortName" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "Currency" ADD COLUMN     "decimalPlaces" INTEGER,
ADD COLUMN     "ediCode" TEXT,
ADD COLUMN     "icon" TEXT,
ADD COLUMN     "languagePrefix" TEXT,
ADD COLUMN     "languagePrefixAddon" TEXT,
ADD COLUMN     "languageSuffix" TEXT,
ADD COLUMN     "languageSuffixAddon" TEXT,
ADD COLUMN     "numberToBasic" DECIMAL(12,4),
ADD COLUMN     "prefix" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "shortName" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "suffix" TEXT;

-- AlterTable
ALTER TABLE "Designation" ADD COLUMN     "code" TEXT,
ADD COLUMN     "remarks" TEXT;

-- AlterTable
ALTER TABLE "Division" ADD COLUMN     "remarks" TEXT;

-- AlterTable
ALTER TABLE "HsCode" ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "unit" TEXT;

-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "blName" TEXT,
ADD COLUMN     "blNoPrefix" TEXT,
ADD COLUMN     "ediCode" TEXT,
ADD COLUMN     "iataCode" TEXT,
ADD COLUMN     "isoCode" TEXT,
ADD COLUMN     "regionId" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "zoneId" TEXT;

-- AlterTable
ALTER TABLE "OrganizationGroup" ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "website" TEXT;

-- AlterTable
ALTER TABLE "PackType" ADD COLUMN     "ediCode" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "RateBasis" ADD COLUMN     "calculationMethod" TEXT,
ADD COLUMN     "containerTypeId" TEXT,
ADD COLUMN     "ediCode" TEXT,
ADD COLUMN     "languageName" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "type" TEXT;

-- AlterTable
ALTER TABLE "Region" ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "Vessel" ADD COLUMN     "builder" TEXT,
ADD COLUMN     "builtOnYear" INTEGER,
ADD COLUMN     "callsign" TEXT,
ADD COLUMN     "code" TEXT,
ADD COLUMN     "draught" DECIMAL(8,2),
ADD COLUMN     "draughtWeight" DECIMAL(10,2),
ADD COLUMN     "grossTonnage" DECIMAL(10,2),
ADD COLUMN     "manager" TEXT,
ADD COLUMN     "nationality" TEXT,
ADD COLUMN     "netTonnage" DECIMAL(10,2),
ADD COLUMN     "owner" TEXT,
ADD COLUMN     "placeOfBuild" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "size" TEXT,
ADD COLUMN     "type" TEXT,
ADD COLUMN     "vesselIdNo" TEXT;

-- AlterTable
ALTER TABLE "Voyage" ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "smeAccountName" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "Zone" ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'ACTIVE';

-- AddForeignKey
ALTER TABLE "Country" ADD CONSTRAINT "Country_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Country" ADD CONSTRAINT "Country_awbCurrencyId_fkey" FOREIGN KEY ("awbCurrencyId") REFERENCES "Currency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Country" ADD CONSTRAINT "Country_localCurrencyId_fkey" FOREIGN KEY ("localCurrencyId") REFERENCES "Currency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "Zone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RateBasis" ADD CONSTRAINT "RateBasis_containerTypeId_fkey" FOREIGN KEY ("containerTypeId") REFERENCES "ContainerType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClauseMaster" ADD CONSTRAINT "ClauseMaster_carrierOrgId_fkey" FOREIGN KEY ("carrierOrgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
