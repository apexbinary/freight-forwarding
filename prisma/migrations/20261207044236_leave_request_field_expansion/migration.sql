-- AlterEnum
ALTER TYPE "LeaveStatus" ADD VALUE 'CANCELLED';

-- AlterTable
ALTER TABLE "LeaveRequest" ADD COLUMN     "annualAvailableDays" INTEGER,
ADD COLUMN     "balanceLeaveEntitlement" INTEGER,
ADD COLUMN     "branchId" TEXT,
ADD COLUMN     "clAvailableDays" INTEGER,
ADD COLUMN     "contactDetail" TEXT,
ADD COLUMN     "dateOfReturnToWork" TIMESTAMP(3),
ADD COLUMN     "departmentHeadId" TEXT,
ADD COLUMN     "leaveApprovedFrom" TIMESTAMP(3),
ADD COLUMN     "leaveApprovedTo" TIMESTAMP(3),
ADD COLUMN     "noOfDays" INTEGER,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "salaryAdvanceRequired" BOOLEAN DEFAULT false;

-- AddForeignKey
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_departmentHeadId_fkey" FOREIGN KEY ("departmentHeadId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
