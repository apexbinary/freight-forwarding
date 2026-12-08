"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import type { ActivityType, ContainerMovementCode, OperationalStatus } from "@/generated/prisma/client";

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

export async function addContainerMovement(containerId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const pickupCode = String(formData.get("pickupCode") ?? "") as ContainerMovementCode;
  const deliveryCode = String(formData.get("deliveryCode") ?? "") as ContainerMovementCode;
  const movementDateRaw = String(formData.get("movementDate") ?? "");
  if (!pickupCode || !deliveryCode || !movementDateRaw) return;

  const movement = await prisma.containerMovement.create({
    data: {
      bookingContainerId: containerId,
      pickupCode,
      deliveryCode,
      movementDate: new Date(movementDateRaw),
      remarks: String(formData.get("remarks") ?? "") || null,
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "ContainerMovement",
    entityId: movement.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath(`/operations/containers/${containerId}`);
  revalidatePath("/operations/container-movement");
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

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

export async function updateContainerEdiData(containerId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const vgmRaw = formData.get("vgm");
  const vgmDateRaw = formData.get("vgmDate");

  const fields = {
    vesselVisit: optionalString(formData, "vesselVisit"),
    outboundVesselVisit: optionalString(formData, "outboundVesselVisit"),
    operatorCode: optionalString(formData, "operatorCode"),
    shippingStatusCode: optionalString(formData, "shippingStatusCode"),
    loadStatus: optionalString(formData, "loadStatus"),
    vesselBayLocation: optionalString(formData, "vesselBayLocation"),
    cfsOperator: optionalString(formData, "cfsOperator"),
    transitCode: optionalString(formData, "transitCode"),
    departureMode: optionalString(formData, "departureMode"),
    declaredSealNumber1: optionalString(formData, "declaredSealNumber1"),
    declaredSealNumber2: optionalString(formData, "declaredSealNumber2"),
    declaredSealNumber3: optionalString(formData, "declaredSealNumber3"),
    temp: optionalString(formData, "temp"),
    tempUom: optionalString(formData, "tempUom"),
    imcoClass: optionalString(formData, "imcoClass"),
    vgm: vgmRaw ? String(vgmRaw) : null,
    vgmDate: vgmDateRaw ? new Date(String(vgmDateRaw)) : null,
    vgmParty: optionalString(formData, "vgmParty"),
    bookingNo: optionalString(formData, "bookingNo"),
    boxAgentName: optionalString(formData, "boxAgentName"),
    railOperatorCode: optionalString(formData, "railOperatorCode"),
  };

  await prisma.containerEdiData.upsert({
    where: { bookingContainerId: containerId },
    update: fields,
    create: { bookingContainerId: containerId, ...fields },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "ContainerEdiData",
    entityId: containerId,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath(`/operations/containers/${containerId}`);
}
