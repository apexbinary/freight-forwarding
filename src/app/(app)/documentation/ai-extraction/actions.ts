"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import type { AiExtractionKind, AiProvider } from "@/generated/prisma/client";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

async function saveFile(companyId: string, bookingId: string, uploadedById: string, file: File) {
  const safeOriginalName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
  const storedName = `${randomUUID()}-${safeOriginalName}`;
  const dir = path.join(process.cwd(), "public", "uploads", "Booking", bookingId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, storedName), Buffer.from(await file.arrayBuffer()));

  return prisma.attachment.create({
    data: {
      companyId,
      entityType: "Booking",
      entityId: bookingId,
      type: "INTERNAL",
      fileUrl: `/uploads/Booking/${bookingId}/${storedName}`,
      fileName: file.name,
      uploadedById,
    },
  });
}

export async function createAiExtractionJob(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const bookingId = String(formData.get("bookingId") ?? "");
  const kind = String(formData.get("kind") ?? "") as AiExtractionKind;
  const provider = String(formData.get("provider") ?? "") as AiProvider | "";
  const query = String(formData.get("query") ?? "").trim() || null;

  if (!bookingId || !kind) return { error: "Booking and extraction type are required." };

  const booking = await prisma.booking.findFirst({ where: { id: bookingId, companyId: session.companyId } });
  if (!booking) return { error: "Booking not found." };

  const files: File[] = [];
  for (const key of ["file1", "file2", "file3"]) {
    const f = formData.get(key);
    if (f instanceof File && f.size > 0) {
      if (f.size > MAX_UPLOAD_BYTES) return { error: `${f.name} exceeds the 10MB limit.` };
      files.push(f);
    }
  }
  if (files.length === 0) return { error: "At least one file is required." };

  const job = await prisma.aiExtractionJob.create({
    data: {
      companyId: session.companyId,
      bookingId,
      kind,
      provider: provider || null,
      query,
      manualNotes: "No AI provider is configured in this environment — fill in extracted fields manually here.",
      createdById: session.userId,
    },
  });

  for (let i = 0; i < files.length; i++) {
    const attachment = await saveFile(session.companyId, bookingId, session.userId, files[i]);
    await prisma.aiExtractionFile.create({
      data: { jobId: job.id, attachmentId: attachment.id, slot: i },
    });
  }

  await recordAudit({
    companyId: session.companyId,
    entityType: "AiExtractionJob",
    entityId: job.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/documentation/ai-extraction");
  redirect(`/documentation/ai-extraction/${job.id}`);
}

export async function updateExtractionNotes(jobId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  await prisma.aiExtractionJob.update({
    where: { id: jobId },
    data: { manualNotes: String(formData.get("manualNotes") ?? "") || null },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "AiExtractionJob",
    entityId: jobId,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath(`/documentation/ai-extraction/${jobId}`);
}
