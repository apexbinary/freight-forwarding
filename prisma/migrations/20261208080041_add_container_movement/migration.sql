-- CreateEnum
CREATE TYPE "ContainerMovementCode" AS ENUM ('EMPTY_DEPOT', 'DELIVERY_LOCATION', 'YARD', 'CONTAINER_TERMINAL');

-- CreateTable
CREATE TABLE "ContainerMovement" (
    "id" TEXT NOT NULL,
    "bookingContainerId" TEXT NOT NULL,
    "pickupCode" "ContainerMovementCode" NOT NULL,
    "deliveryCode" "ContainerMovementCode" NOT NULL,
    "movementDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContainerMovement_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ContainerMovement" ADD CONSTRAINT "ContainerMovement_bookingContainerId_fkey" FOREIGN KEY ("bookingContainerId") REFERENCES "BookingContainer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
