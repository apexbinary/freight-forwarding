-- AlterTable
ALTER TABLE "BookingCharge" ADD COLUMN     "prorated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "proratedFromId" TEXT;

-- AddForeignKey
ALTER TABLE "BookingCharge" ADD CONSTRAINT "BookingCharge_proratedFromId_fkey" FOREIGN KEY ("proratedFromId") REFERENCES "BookingCharge"("id") ON DELETE SET NULL ON UPDATE CASCADE;
