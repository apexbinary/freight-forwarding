"use server";

import { revalidatePath } from "next/cache";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

export async function getSidebarData(entityType: string, entityId: string) {
  const [comments, attachments, followUps, notifications, history] = await Promise.all([
    prisma.comment.findMany({
      where: { entityType, entityId },
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.attachment.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.followUp.findMany({
      where: { entityType, entityId },
      include: { assignedTo: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.notificationLog.findMany({
      where: { entityType, entityId },
      include: { sentBy: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.findMany({
      where: { entityType, entityId },
      include: { changedBy: true },
      orderBy: { changedAt: "desc" },
      take: 50,
    }),
  ]);

  return { comments, attachments, followUps, notifications, history };
}

export async function addComment(
  entityType: string,
  entityId: string,
  pathname: string,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;

  await prisma.comment.create({
    data: { companyId: session.companyId, entityType, entityId, userId: session.userId, body },
  });

  revalidatePath(pathname);
}

export async function addAttachment(
  entityType: string,
  entityId: string,
  pathname: string,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const file = formData.get("file");
  const externalLink = String(formData.get("externalLink") ?? "").trim();
  const labelInput = String(formData.get("fileName") ?? "").trim();

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_UPLOAD_BYTES) return;

    const safeOriginalName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    const storedName = `${randomUUID()}-${safeOriginalName}`;
    const dir = path.join(process.cwd(), "public", "uploads", entityType, entityId);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, storedName), Buffer.from(await file.arrayBuffer()));

    await prisma.attachment.create({
      data: {
        companyId: session.companyId,
        entityType,
        entityId,
        type: "INTERNAL",
        fileUrl: `/uploads/${entityType}/${entityId}/${storedName}`,
        fileName: labelInput || file.name,
        uploadedById: session.userId,
      },
    });
  } else if (externalLink) {
    await prisma.attachment.create({
      data: {
        companyId: session.companyId,
        entityType,
        entityId,
        type: "EXTERNAL",
        externalLink,
        fileName: labelInput || null,
        uploadedById: session.userId,
      },
    });
  } else {
    return;
  }

  revalidatePath(pathname);
}

export async function sendNotification(
  entityType: string,
  entityId: string,
  pathname: string,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const channel = String(formData.get("channel") ?? "");
  const recipient = String(formData.get("recipient") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!channel || !recipient || !message) return;

  // No WhatsApp Business API / email provider is configured in this
  // environment — this records intent only, it never actually sends.
  await prisma.notificationLog.create({
    data: {
      companyId: session.companyId,
      entityType,
      entityId,
      channel: channel as "WHATSAPP" | "EMAIL",
      recipient,
      message,
      sentById: session.userId,
    },
  });

  revalidatePath(pathname);
}

export async function addFollowUp(
  entityType: string,
  entityId: string,
  pathname: string,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const dueDateRaw = String(formData.get("dueDate") ?? "");
  if (!dueDateRaw) return;

  await prisma.followUp.create({
    data: {
      companyId: session.companyId,
      entityType,
      entityId,
      dueDate: new Date(dueDateRaw),
      remarks: String(formData.get("remarks") ?? "") || null,
      createdById: session.userId,
    },
  });

  revalidatePath(pathname);
}
