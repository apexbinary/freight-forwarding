"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import type { ActivityType, OperationalStatus } from "@/generated/prisma/client";

export async function addContainerActivity(containerId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const activityType = String(formData.get("activityType") ?? "") as ActivityType;
  const activityDateRaw = String(formData.get("activityDate") ?? "");
  if (!activityType || !activityDateRaw) return;

  const activity = await prisma.containerActivity.create({
    data: {
      bookingContainerId: containerId,
      activityType,
      activityDate: new Date(activityDateRaw),
      terminal: String(formData.get("terminal") ?? "") || null,
      remarks: String(formData.get("remarks") ?? "") || null,
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "ContainerActivity",
    entityId: activity.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath(`/operations/containers/${containerId}`);
}

export async function updateOperationalStatus(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const operationalStatus = String(formData.get("operationalStatus") ?? "") as OperationalStatus;
  if (!operationalStatus) return;

  await prisma.booking.update({ where: { id: bookingId }, data: { operationalStatus } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: bookingId,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Operational Status -> ${operationalStatus}`,
  });

  revalidatePath(`/bookings/${bookingId}`);
}
