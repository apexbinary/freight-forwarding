"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { nextEnquiryNo, nextShipmentNo, nextJobNo, nextQuoteNo } from "@/lib/documents/numbering";
import { buildEdiCsv } from "@/lib/documents/edi";
import type { Department, PartyType } from "@/generated/prisma/client";

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

export async function createEnquiry(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const department = String(formData.get("department") ?? "") as Department;
  const clientOrgId = String(formData.get("clientOrgId") ?? "");
  if (!department || !clientOrgId) {
    return { error: "Department and Client are required." };
  }

  const enquiryNo = await nextEnquiryNo(session.companyId);

  const booking = await prisma.booking.create({
    data: {
      companyId: session.companyId,
      branchId: session.branchId,
      createdById: session.userId,
      department,
      enquiryNo,
      clientOrgId,
      porId: optionalString(formData, "porId"),
      polId: optionalString(formData, "polId"),
      podId: optionalString(formData, "podId"),
      pofId: optionalString(formData, "pofId"),
      incoTerm: optionalString(formData, "incoTerm"),
      serviceType: optionalString(formData, "serviceType"),
      carrierOrgId: optionalString(formData, "carrierOrgId"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: booking.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/customer-service/enquiries");
  redirect(`/bookings/${booking.id}`);
}

export async function updateBookingHeader(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      clientOrgId: String(formData.get("clientOrgId") ?? ""),
      porId: optionalString(formData, "porId"),
      polId: optionalString(formData, "polId"),
      podId: optionalString(formData, "podId"),
      pofId: optionalString(formData, "pofId"),
      incoTerm: optionalString(formData, "incoTerm"),
      serviceType: optionalString(formData, "serviceType"),
      carrierOrgId: optionalString(formData, "carrierOrgId"),
      vesselId: optionalString(formData, "vesselId"),
      voyageId: optionalString(formData, "voyageId"),
      etd: formData.get("etd") ? new Date(String(formData.get("etd"))) : null,
      eta: formData.get("eta") ? new Date(String(formData.get("eta"))) : null,
      remarks: optionalString(formData, "remarks"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: bookingId,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function generateQuotation(bookingId: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const quoteNo = await nextQuoteNo(session.companyId);
  const quotation = await prisma.quotation.create({
    data: { companyId: session.companyId, bookingId, quoteNo, createdById: session.userId },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Quotation",
    entityId: quotation.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath(`/bookings/${bookingId}`);
  redirect(`/quotations/list/${quotation.id}`);
}

export async function generateShipment(bookingId: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.shipmentNo) return;

  const shipmentNo = await nextShipmentNo(session.companyId);
  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      shipmentNo,
      shipmentDate: new Date(),
      shipmentStatus: "BOOKED",
      blStatus: "CREATED",
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: bookingId,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Generated Shipment ${shipmentNo}`,
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function generateJob(bookingId: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.jobNo) return;

  const jobNo = await nextJobNo(session.companyId);
  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      jobNo,
      jobDate: new Date(),
      jobStatus: "OPENED",
      operationalStatus: "OPENED",
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: bookingId,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Generated Job ${jobNo}`,
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function addBookingParty(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const type = String(formData.get("type") ?? "") as PartyType;
  const orgId = String(formData.get("orgId") ?? "");
  if (!type || !orgId) return;

  await prisma.bookingParty.create({ data: { bookingId, type, orgId } });
  revalidatePath(`/bookings/${bookingId}`);
}

export async function addBookingContainer(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const pcs = formData.get("pcs") ? Number(formData.get("pcs")) : null;
  const grossWeight = formData.get("grossWeight") ? String(formData.get("grossWeight")) : null;
  const volume = formData.get("volume") ? String(formData.get("volume")) : null;

  await prisma.bookingContainer.create({
    data: {
      bookingId,
      containerTypeId: optionalString(formData, "containerTypeId"),
      containerNo: optionalString(formData, "containerNo"),
      sealNo: optionalString(formData, "sealNo"),
      pcs,
      grossWeight: grossWeight ?? undefined,
      volume: volume ?? undefined,
      commodityId: optionalString(formData, "commodityId"),
      isActual: formData.get("isActual") === "on",
    },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function addBookingCharge(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const chargeMasterId = String(formData.get("chargeMasterId") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  if (!chargeMasterId || !currencyId) return;

  await prisma.bookingCharge.create({
    data: {
      bookingId,
      chargeMasterId,
      currencyId,
      qty: String(formData.get("qty") ?? "1"),
      saleRate: String(formData.get("saleRate") ?? "0"),
      costRate: String(formData.get("costRate") ?? "0"),
    },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function generateProrate(jobBookingId: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const job = await prisma.booking.findFirst({
    where: { id: jobBookingId, companyId: session.companyId },
    include: {
      charges: { where: { prorated: false } },
      childShipments: { include: { containers: true } },
    },
  });
  if (!job || !job.jobNo || job.childShipments.length === 0) return;

  const weights = job.childShipments.map((s) => ({
    id: s.id,
    weight: s.containers.reduce((sum, c) => sum + Number(c.grossWeight ?? 0), 0),
  }));
  const totalWeight = weights.reduce((sum, w) => sum + w.weight, 0);
  if (totalWeight <= 0) return;

  for (const charge of job.charges) {
    for (const w of weights) {
      const share = w.weight / totalWeight;
      if (share <= 0) continue;
      await prisma.bookingCharge.create({
        data: {
          bookingId: w.id,
          chargeMasterId: charge.chargeMasterId,
          currencyId: charge.currencyId,
          qty: 1,
          saleRate: Number(charge.qty) * Number(charge.saleRate) * share,
          costRate: Number(charge.qty) * Number(charge.costRate) * share,
          prorated: true,
          proratedFromId: charge.id,
        },
      });
    }
  }

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: jobBookingId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: `Generated prorate across ${job.childShipments.length} shipment(s)`,
  });

  revalidatePath(`/bookings/${jobBookingId}`);
}

export async function attachShipment(jobBookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const shipmentId = String(formData.get("shipmentId") ?? "");
  if (!shipmentId) return;

  const [job, shipment] = await Promise.all([
    prisma.booking.findFirst({ where: { id: jobBookingId, companyId: session.companyId } }),
    prisma.booking.findFirst({ where: { id: shipmentId, companyId: session.companyId } }),
  ]);
  if (!job || !job.jobNo || !shipment || shipment.parentBookingId || shipment.id === job.id) return;

  await prisma.booking.update({ where: { id: shipmentId }, data: { parentBookingId: jobBookingId } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: shipmentId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: `Attached to Job ${job.jobNo}`,
  });

  revalidatePath(`/bookings/${jobBookingId}`);
}

export async function detachShipment(jobBookingId: string, shipmentId: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  await prisma.booking.update({
    where: { id: shipmentId },
    data: { parentBookingId: null },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: shipmentId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: "Detached from Job",
  });

  revalidatePath(`/bookings/${jobBookingId}`);
}

export async function generateEdi(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const ediFormatId = String(formData.get("ediFormatId") ?? "");
  if (!ediFormatId) return;

  const [booking, ediFormat] = await Promise.all([
    prisma.booking.findFirst({
      where: { id: bookingId, companyId: session.companyId },
      include: { containers: { include: { containerType: true, ediData: true } } },
    }),
    prisma.ediFormat.findFirst({ where: { id: ediFormatId, companyId: session.companyId } }),
  ]);
  if (!booking || !ediFormat) return;

  const csv = buildEdiCsv(
    booking.containers.map((c) => ({
      containerNo: c.containerNo,
      sealNo: c.sealNo,
      isoCode: c.containerType?.isoCode ?? null,
      pcs: c.pcs,
      grossWeight: c.grossWeight?.toString() ?? null,
      vesselVisit: c.ediData?.vesselVisit ?? null,
      outboundVesselVisit: c.ediData?.outboundVesselVisit ?? null,
      operatorCode: c.ediData?.operatorCode ?? null,
      shippingStatusCode: c.ediData?.shippingStatusCode ?? null,
      loadStatus: c.ediData?.loadStatus ?? null,
      vesselBayLocation: c.ediData?.vesselBayLocation ?? null,
      cfsOperator: c.ediData?.cfsOperator ?? null,
      transitCode: c.ediData?.transitCode ?? null,
      departureMode: c.ediData?.departureMode ?? null,
      declaredSealNumber1: c.ediData?.declaredSealNumber1 ?? null,
      declaredSealNumber2: c.ediData?.declaredSealNumber2 ?? null,
      declaredSealNumber3: c.ediData?.declaredSealNumber3 ?? null,
      temp: c.ediData?.temp ?? null,
      tempUom: c.ediData?.tempUom ?? null,
      imcoClass: c.ediData?.imcoClass ?? null,
      vgm: c.ediData?.vgm?.toString() ?? null,
      vgmDate: c.ediData?.vgmDate?.toISOString().slice(0, 10) ?? null,
      vgmParty: c.ediData?.vgmParty ?? null,
      bookingNo: c.ediData?.bookingNo ?? booking.jobNo ?? booking.shipmentNo ?? booking.enquiryNo,
      boxAgentName: c.ediData?.boxAgentName ?? null,
      railOperatorCode: c.ediData?.railOperatorCode ?? null,
    }))
  );

  const fileName = `${Date.now()}-${ediFormat.code}.csv`;
  const dir = path.join(process.cwd(), "public", "exports", "edi", bookingId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), csv, "utf-8");

  const ediExport = await prisma.ediExport.create({
    data: {
      companyId: session.companyId,
      bookingId,
      ediFormatId,
      fileUrl: `/exports/edi/${bookingId}/${fileName}`,
      generatedById: session.userId,
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: bookingId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: `Generated EDI (${ediFormat.name}): ${ediExport.fileUrl}`,
  });

  revalidatePath(`/bookings/${bookingId}`);
}
