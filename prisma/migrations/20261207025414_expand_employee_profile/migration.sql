-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "annualLeaveDays" INTEGER,
ADD COLUMN     "bankRoutingCode" TEXT,
ADD COLUMN     "branchId" TEXT,
ADD COLUMN     "casualLeaveDays" INTEGER,
ADD COLUMN     "dateOfBirth" TIMESTAMP(3),
ADD COLUMN     "departmentHeadId" TEXT,
ADD COLUMN     "displayName" TEXT,
ADD COLUMN     "emergencyLeaveDays" INTEGER,
ADD COLUMN     "employeeType" TEXT,
ADD COLUMN     "employmentStatus" TEXT,
ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "gender" TEXT,
ADD COLUMN     "grade" TEXT,
ADD COLUMN     "ibanNo" TEXT,
ADD COLUMN     "lastName" TEXT,
ADD COLUMN     "maritalStatus" TEXT,
ADD COLUMN     "middleName" TEXT,
ADD COLUMN     "molId" TEXT,
ADD COLUMN     "nationality" TEXT,
ADD COLUMN     "officeEmailId" TEXT,
ADD COLUMN     "officeMobileNo" TEXT,
ADD COLUMN     "officePhoneNo" TEXT,
ADD COLUMN     "otherLeaveDays" INTEGER,
ADD COLUMN     "personalWebsite" TEXT,
ADD COLUMN     "phoneNo" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "sickLeaveDays" INTEGER;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_departmentHeadId_fkey" FOREIGN KEY ("departmentHeadId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
