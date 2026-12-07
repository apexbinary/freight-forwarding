-- AlterEnum
ALTER TYPE "EnquiryStatus" ADD VALUE 'QUOTED';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "commodityId" TEXT,
ADD COLUMN     "eBookingUserId" TEXT,
ADD COLUMN     "salesCoordinatorId" TEXT;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_salesCoordinatorId_fkey" FOREIGN KEY ("salesCoordinatorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eBookingUserId_fkey" FOREIGN KEY ("eBookingUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_commodityId_fkey" FOREIGN KEY ("commodityId") REFERENCES "Commodity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
