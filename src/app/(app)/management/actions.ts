"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";

// 04-reference-field-inventory.md M2 "Data Backup Export" — stubbed service,
// same "logged not actually run" pattern as EDI/WhatsApp: no real export
// file is ever produced, the request (and its selected categories) is just
// recorded, and the real app's "one request per day" rule is enforced here.
export async function requestBackup(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "MANAGEMENT", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const categories = formData.getAll("categories").map(String).filter(Boolean);
  if (categories.length === 0) return { error: "Select at least one category." };

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayCount = await prisma.backupRequest.count({
    where: { companyId: session.companyId, requestedAt: { gte: startOfDay } },
  });
  if (todayCount >= 1) return { error: "Daily limit reached: 1 backup request per day." };

  const request = await prisma.backupRequest.create({
    data: {
      companyId: session.companyId,
      categories,
      requestedById: session.userId,
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "BackupRequest",
    entityId: request.id,
    action: "CREATE",
    changedById: session.userId,
    remarks: `Requested backup: ${categories.join(", ")}`,
  });

  revalidatePath("/management/data-backup-export");
  return undefined;
}
