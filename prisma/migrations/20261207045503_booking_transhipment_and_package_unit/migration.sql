-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "isTranshipment" BOOLEAN DEFAULT false,
ADD COLUMN     "packageUnit" TEXT,
ADD COLUMN     "transhipmentEta" TIMESTAMP(3);
