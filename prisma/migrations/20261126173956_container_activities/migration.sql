-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('EXPORT_CARGO_RECEIPT', 'IMPORT_CARGO_DELIVERY', 'EXPORT_CONTAINER_LOADING', 'IMPORT_CONTAINER_UNLOADING');

-- CreateTable
CREATE TABLE "ContainerActivity" (
    "id" TEXT NOT NULL,
    "bookingContainerId" TEXT NOT NULL,
    "activityType" "ActivityType" NOT NULL,
    "activityDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "terminal" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContainerActivity_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ContainerActivity" ADD CONSTRAINT "ContainerActivity_bookingContainerId_fkey" FOREIGN KEY ("bookingContainerId") REFERENCES "BookingContainer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
