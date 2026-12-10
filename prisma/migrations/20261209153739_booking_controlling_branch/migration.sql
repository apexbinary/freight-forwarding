-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "controllingBranchId" TEXT;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_controllingBranchId_fkey" FOREIGN KEY ("controllingBranchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
