"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";
import { KPI_MILESTONES } from "@/lib/customerService/kpiMilestones";
import type { Status } from "@/generated/prisma/client";

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

function optionalDate(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : new Date(v);
}

export async function createSailingSchedule(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "CUSTOMER_SERVICE", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const schedule = await prisma.sailingSchedule.create({
    data: {
      companyId: session.companyId,
      vesselId: optionalString(formData, "vesselId"),
      voyageNo: optionalString(formData, "voyageNo"),
      carrierOrgId: optionalString(formData, "carrierOrgId"),
      carrierRefNo: optionalString(formData, "carrierRefNo"),
      transitTime: optionalString(formData, "transitTime") ?? "Ex 6 (in Days)",
      categoryFcl: formData.get("categoryFcl") === "true",
      categoryLcl: formData.get("categoryLcl") === "true",
      categoryCoload: formData.get("categoryCoload") === "true",
      status: (String(formData.get("status") ?? "ACTIVE") as Status),
      remarks: optionalString(formData, "remarks"),
      isPublishWeb: formData.get("isPublishWeb") === "true",
      polId: optionalString(formData, "polId"),
      polEta: optionalDate(formData, "polEta"),
      polEtd: optionalDate(formData, "polEtd"),
      cutoff: optionalDate(formData, "cutoff"),
      podId: optionalString(formData, "podId"),
      podEta: optionalDate(formData, "podEta"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SailingSchedule",
    entityId: schedule.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/customer-service/sailing-schedule");
}

export async function createDockSchedule(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "CUSTOMER_SERVICE", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const branchId = String(formData.get("branchId") ?? "");
  const dateRaw = String(formData.get("date") ?? "");
  if (!branchId || !dateRaw) return { error: "Branch and Date are required." };

  const schedule = await prisma.dockSchedule.create({
    data: {
      companyId: session.companyId,
      branchId,
      date: new Date(dateRaw),
      scheduleTime: optionalString(formData, "scheduleTime"),
      status: (String(formData.get("status") ?? "ACTIVE") as Status),
      vehicleNo: optionalString(formData, "vehicleNo"),
      truckType: optionalString(formData, "truckType"),
      containerNo: optionalString(formData, "containerNo"),
      refNo: optionalString(formData, "refNo"),
      clientOrgId: optionalString(formData, "clientOrgId"),
      allocatedDock: optionalString(formData, "allocatedDock"),
      loadingUnloadingType: optionalString(formData, "loadingUnloadingType"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "DockSchedule",
    entityId: schedule.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/customer-service/dock-schedule");
}

export async function upsertBookingKpi(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "CUSTOMER_SERVICE", "edit");

  const data: Record<string, Date | string | null> = {};
  for (const m of KPI_MILESTONES) {
    data[m.key] = optionalDate(formData, m.key);
  }
  data.otherRemarks = optionalString(formData, "otherRemarks");
  data.remarks = optionalString(formData, "remarks");

  await prisma.bookingKpi.upsert({
    where: { bookingId },
    create: { bookingId, ...data },
    update: data,
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "BookingKpi",
    entityId: bookingId,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/customer-service/reports/kpi-report");
  revalidatePath("/customer-service/reports/kpi-status");
}

export async function upsertBookingCustoms(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "CUSTOMER_SERVICE", "edit");

  const data = {
    manifestSent: formData.get("manifestSent") === "true",
    atbOn: optionalDate(formData, "atbOn"),
    icdCarryInDate: optionalDate(formData, "icdCarryInDate"),
    wharfagePaidDate: optionalDate(formData, "wharfagePaidDate"),
    customsReleaseDate: optionalDate(formData, "customsReleaseDate"),
    portChargesGeneratedOn: optionalDate(formData, "portChargesGeneratedOn"),
    borderCrossingDate: optionalDate(formData, "borderCrossingDate"),
    bondValidationDate: optionalDate(formData, "bondValidationDate"),
    chemicalPermitDg: formData.get("chemicalPermitDg") === "true",
    portClerk: optionalString(formData, "portClerk"),
    emptyContainerReturnDate: optionalDate(formData, "emptyContainerReturnDate"),
    truckTrailerNo: optionalString(formData, "truckTrailerNo"),
    tansadAssessedBy: optionalString(formData, "tansadAssessedBy"),
    assessmentNo: optionalString(formData, "assessmentNo"),
    assessmentDate: optionalDate(formData, "assessmentDate"),
  };

  await prisma.bookingCustoms.upsert({
    where: { bookingId },
    create: { bookingId, ...data },
    update: data,
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "BookingCustoms",
    entityId: bookingId,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/customer-service/reports/job-shipment-kpi-details");
}

const SHIPMENT_DSR_DATE_FIELDS = [
  "cargoAllocationReceivedDate",
  "dischargeDate",
  "freeDaysEndDate",
  "releaseOrderDate",
  "doReceivedDate",
  "portChargesPaidDate",
  "truckCardsReceivedDate",
  "t1RefDate",
  "loadingDate",
  "finalDestinationArrivalDate",
  "cargoOffloadedDate",
  "assessmentSentToClientDate",
  "dutiesPaidDate",
  "dutiesReflectedInSystemDate",
  "tbsInvoiceReceivedDate",
  "tbsPaymentReflectedDate",
  "assessmentReceivedDate",
  "wharfageReceivedDate",
  "wharfagePaidDate",
  "declarationDate",
  "stuffingCompletedDate",
  "loadingPermissionReceivedDate",
  "portChargesInvoiceRequestDate",
  "portChargesInvoiceReceivedDate",
  "physicalVerificationLocalDate",
  "portChargesReceivedDate",
  "bondCancellationDate",
  "storingOrderRequestDate",
  "storingOrderReceiveDate",
  "demurrageInvoiceRequestDate",
  "demurrageInvoicePaidDate",
  "emptyContainerReturnedOffloadedDate",
] as const;

const SHIPMENT_DSR_TEXT_FIELDS = [
  "customerRefNo",
  "currentStatus",
  "destinationText",
  "borderPoint",
  "invoiceNumber",
  "packageType",
  "cargoDesc",
  "size",
  "lineName",
  "truckTrailerNo",
  "cargoTerminal",
  "deliveryNote",
  "shipmentType",
  "comments",
] as const;

export async function upsertShipmentDsr(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "CUSTOMER_SERVICE", "edit");

  const data: Record<string, Date | string | number | null> = {};
  for (const f of SHIPMENT_DSR_DATE_FIELDS) data[f] = optionalDate(formData, f);
  for (const f of SHIPMENT_DSR_TEXT_FIELDS) data[f] = optionalString(formData, f);
  const totalPcsRaw = String(formData.get("totalPcs") ?? "").trim();
  data.totalPcs = totalPcsRaw === "" ? null : Number.parseInt(totalPcsRaw, 10);
  const weightRaw = String(formData.get("weight") ?? "").trim();
  data.weight = weightRaw === "" ? null : weightRaw;

  await prisma.shipmentDsr.upsert({
    where: { bookingId },
    create: { bookingId, ...data },
    update: data,
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "ShipmentDsr",
    entityId: bookingId,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/customer-service/reports/shipment-dsr-format2");
  revalidatePath("/customer-service/reports/shipment-dsr-format1");
}
