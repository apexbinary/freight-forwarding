-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "boeNo" TEXT;

-- AlterTable
ALTER TABLE "GLEntry" ADD COLUMN     "fcyCredit" DECIMAL(14,2),
ADD COLUMN     "fcyDebit" DECIMAL(14,2);

-- AlterTable
ALTER TABLE "Voucher" ADD COLUMN     "book" TEXT,
ADD COLUMN     "bookingId" TEXT,
ADD COLUMN     "exRate" DECIMAL(14,6),
ADD COLUMN     "glDate" TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "Voucher" ADD CONSTRAINT "Voucher_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;
