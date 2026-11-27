-- CreateEnum
CREATE TYPE "AiExtractionKind" AS ENUM ('SINGLE_FILE', 'TWO_FILE_COMPARE', 'N_FILE_COMPARE');

-- CreateEnum
CREATE TYPE "AiProvider" AS ENUM ('CHATGPT', 'GEMINI');

-- CreateTable
CREATE TABLE "AiExtractionJob" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "kind" "AiExtractionKind" NOT NULL,
    "provider" "AiProvider",
    "query" TEXT,
    "manualNotes" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiExtractionJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiExtractionFile" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "attachmentId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,

    CONSTRAINT "AiExtractionFile_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "AiExtractionJob" ADD CONSTRAINT "AiExtractionJob_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiExtractionJob" ADD CONSTRAINT "AiExtractionJob_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiExtractionJob" ADD CONSTRAINT "AiExtractionJob_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiExtractionFile" ADD CONSTRAINT "AiExtractionFile_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "AiExtractionJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiExtractionFile" ADD CONSTRAINT "AiExtractionFile_attachmentId_fkey" FOREIGN KEY ("attachmentId") REFERENCES "Attachment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
