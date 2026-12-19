"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { postVoucherToGL, unpostVoucherFromGL } from "@/lib/accounts/gl";
import { nextVoucherNo, nextPaymentRequestNo } from "@/lib/documents/numbering";
import type { VoucherStatus } from "@/generated/prisma/client";

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

// D17 Voucher Batch Processing — bulk status change across every voucher
// matching the filter set, reusing the same GL post/unpost helpers as the
// single-voucher changeVoucherStatus/quickChangeVoucherStatus actions
// (src/app/(app)/accounts/actions.ts) rather than reimplementing posting.
export async function bulkChangeVoucherStatus(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const newStatus = String(formData.get("newStatus") ?? "") as VoucherStatus;
  const voucherIds = formData.getAll("voucherIds").map(String);
  if (!newStatus || voucherIds.length === 0) return;

  const vouchers = await prisma.voucher.findMany({
    where: { id: { in: voucherIds }, companyId: session.companyId },
  });

  for (const v of vouchers) {
    if (newStatus === "POSTED" && v.status !== "POSTED") {
      const result = await postVoucherToGL(session.companyId, v.id);
      if (!result.ok) continue;
    } else if (newStatus !== "POSTED" && v.status === "POSTED") {
      await unpostVoucherFromGL(v.id);
    }
    await prisma.voucher.update({ where: { id: v.id }, data: { status: newStatus } });
    await recordAudit({
      companyId: session.companyId,
      entityType: "Voucher",
      entityId: v.id,
      action: "STATUS_CHANGE",
      changedById: session.userId,
      remarks: `Batch status -> ${newStatus}`,
    });
  }

  revalidatePath("/documentation/voucher-batch-processing");
}

// D16 Update DO - Closed Job
export async function updateClosedJobDo(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const doDateRaw = optionalString(formData, "doDate");

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      doNo: optionalString(formData, "doNo"),
      doStatus: optionalString(formData, "doStatus"),
      doDate: doDateRaw ? new Date(doDateRaw) : null,
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: bookingId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: "Updated DO details",
  });

  revalidatePath("/documentation/update-do-closed-job");
}

// D7 Charge Template List
export async function createChargeTemplate(_prev: { error?: string; path?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };

  const template = await prisma.chargeTemplate.create({
    data: {
      companyId: session.companyId,
      name,
      branchId: optionalString(formData, "branchId"),
      clientOrgId: optionalString(formData, "clientOrgId"),
    },
  });

  revalidatePath("/documentation/charge-templates");
  return { path: `/documentation/charge-templates/${template.id}` };
}

export async function updateChargeTemplate(id: string, _prev: { error?: string; path?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };

  await prisma.chargeTemplate.update({
    where: { id },
    data: {
      name,
      branchId: optionalString(formData, "branchId"),
      clientOrgId: optionalString(formData, "clientOrgId"),
      status: (String(formData.get("status") ?? "ACTIVE") as "ACTIVE" | "INVALID" | "BLOCK"),
    },
  });

  revalidatePath("/documentation/charge-templates");
  revalidatePath(`/documentation/charge-templates/${id}`);
  return {};
}

export async function addChargeTemplateLine(templateId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const chargeMasterId = String(formData.get("chargeMasterId") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  if (!chargeMasterId || !currencyId) return;

  await prisma.chargeTemplateLine.create({
    data: {
      chargeTemplateId: templateId,
      chargeMasterId,
      currencyId,
      qty: String(formData.get("qty") || "1"),
      saleRate: String(formData.get("saleRate") || "0"),
      costRate: String(formData.get("costRate") || "0"),
    },
  });

  revalidatePath("/documentation/charge-templates");
}

export async function deleteChargeTemplateLine(lineId: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  await prisma.chargeTemplateLine.delete({ where: { id: lineId } });
  revalidatePath("/documentation/charge-templates");
}

// Applies every line of a template to a booking as new BookingCharge rows —
// the one pull-in integration point this clone wires up (the real app's
// deeper pull-in during Enquiry/Shipment/Job/Quote generation is not).
export async function applyChargeTemplateToBooking(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const chargeTemplateId = String(formData.get("chargeTemplateId") ?? "");
  if (!chargeTemplateId) return;

  const template = await prisma.chargeTemplate.findFirst({
    where: { id: chargeTemplateId, companyId: session.companyId },
    include: { lines: true },
  });
  if (!template) return;

  for (const line of template.lines) {
    await prisma.bookingCharge.create({
      data: {
        bookingId,
        chargeMasterId: line.chargeMasterId,
        currencyId: line.currencyId,
        qty: line.qty,
        saleRate: line.saleRate,
        costRate: line.costRate,
      },
    });
  }

  revalidatePath(`/bookings/${bookingId}`);
}

// D14 Payment Request Monitor
export async function createPaymentRequest(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const orgId = String(formData.get("orgId") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  if (!orgId || !currencyId || !amount) {
    return { error: "Account, currency, and amount are required." };
  }

  const requestNo = await nextPaymentRequestNo(session.companyId);

  await prisma.paymentRequest.create({
    data: {
      companyId: session.companyId,
      branchId: session.branchId,
      orgId,
      currencyId,
      amount,
      requestNo,
      bookingId: optionalString(formData, "bookingId"),
      narration: optionalString(formData, "narration"),
      createdById: session.userId,
    },
  });

  revalidatePath("/documentation/payment-requests");
  redirect("/documentation/payment-requests");
}

// Approves a request by generating a real PAYMENT_VOUCHER Voucher row,
// reusing createSimpleVoucher's data shape (src/app/(app)/accounts/actions.ts)
// rather than reimplementing voucher creation.
export async function generatePaymentRequestVoucher(paymentRequestId: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const request = await prisma.paymentRequest.findFirst({
    where: { id: paymentRequestId, companyId: session.companyId },
  });
  if (!request || request.status !== "WAITING_APPROVAL") return;

  const voucherNo = await nextVoucherNo(session.companyId, "PAYMENT_VOUCHER");
  const voucher = await prisma.voucher.create({
    data: {
      companyId: session.companyId,
      branchId: request.branchId,
      createdById: session.userId,
      jtmCode: "PAYMENT_VOUCHER",
      voucherNo,
      orgId: request.orgId,
      currencyId: request.currencyId,
      amount: request.amount,
      remarks: request.narration,
    },
  });

  await prisma.paymentRequest.update({
    where: { id: paymentRequestId },
    data: { status: "VOUCHER_GENERATED", voucherId: voucher.id },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "PaymentRequest",
    entityId: paymentRequestId,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Generated ${voucher.voucherNo}`,
  });

  revalidatePath("/documentation/payment-requests");
}

// D15 Truck Position Upload — paste-box bulk upload, same two-input-style
// convention as the other bulk-upload screens in this app. One row per
// line: jobNo,truckNo,position,date
export async function uploadTruckPositions(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const raw = String(formData.get("rows") ?? "");
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);

  let created = 0;
  for (const line of lines) {
    const [jobNo, truckNo, position, dateStr] = line.split(",").map((s) => s.trim());
    if (!jobNo || !truckNo) continue;
    const booking = await prisma.booking.findFirst({ where: { companyId: session.companyId, jobNo } });
    if (!booking) continue;
    await prisma.truckPosition.create({
      data: {
        bookingId: booking.id,
        truckNo,
        position: position || "—",
        recordedAt: dateStr ? new Date(dateStr) : new Date(),
      },
    });
    created++;
  }

  revalidatePath("/documentation/truck-position-upload");
}

// D3 Bulk Cost Entry — simplified vs. the reference app (no Dr/Cr, PP/CC, Tax
// Group Code, Prorate Method, Ex.Rate — no existing schema home for these).
// Creates one BookingCharge per selected booking.
export async function bulkCostEntry(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const bookingIds = formData.getAll("bookingIds").map(String);
  const chargeMasterId = String(formData.get("chargeMasterId") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  const side = String(formData.get("side") ?? "cost");
  const qty = String(formData.get("qty") || "1");
  const rate = String(formData.get("rate") || "0");
  if (bookingIds.length === 0 || !chargeMasterId || !currencyId) return;

  for (const bookingId of bookingIds) {
    await prisma.bookingCharge.create({
      data: {
        bookingId,
        chargeMasterId,
        currencyId,
        qty,
        saleRate: side === "sale" ? rate : "0",
        costRate: side === "cost" ? rate : "0",
      },
    });
  }

  revalidatePath("/documentation/bulk-cost-entry");
}

// D8 Container No. Upload — paste-box: jobNo,containerNo,sealNo per line.
export async function uploadContainerNos(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const raw = String(formData.get("rows") ?? "");
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    const [jobNo, containerNo, sealNo, isoCode] = line.split(",").map((s) => s.trim());
    if (!jobNo || !containerNo) continue;
    const booking = await prisma.booking.findFirst({ where: { companyId: session.companyId, jobNo } });
    if (!booking) continue;
    const containerType = isoCode ? await prisma.containerType.findFirst({ where: { isoCode } }) : null;
    await prisma.bookingContainer.create({
      data: {
        bookingId: booking.id,
        containerNo,
        sealNo: sealNo || null,
        containerTypeId: containerType?.id,
        isActual: true,
      },
    });
  }

  revalidatePath("/documentation/container-no-upload");
}

// D9 Container Transport Upload — paste-box:
// jobNo,containerNo,driverName,amount,currencyCode per line. Posted as a
// BookingCharge against an auto-ensured "Container Transport" charge master
// (no dedicated driver/vehicle field exists elsewhere in the schema, so the
// driver name + container no are recorded in BookingCharge.remarks instead
// of a parallel model).
export async function uploadContainerTransport(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const raw = String(formData.get("rows") ?? "");
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);

  const chargeMaster = await prisma.chargeMaster.upsert({
    where: { companyId_code: { companyId: session.companyId, code: "TRANSPORT" } },
    update: {},
    create: { companyId: session.companyId, code: "TRANSPORT", name: "Container Transport" },
  });

  for (const line of lines) {
    const [jobNo, containerNo, driverName, amount, currencyCode] = line.split(",").map((s) => s.trim());
    if (!jobNo || !amount) continue;
    const booking = await prisma.booking.findFirst({ where: { companyId: session.companyId, jobNo } });
    if (!booking) continue;
    const currency = await prisma.currency.findFirst({ where: { code: currencyCode || "INR" } });
    if (!currency) continue;
    await prisma.bookingCharge.create({
      data: {
        bookingId: booking.id,
        chargeMasterId: chargeMaster.id,
        currencyId: currency.id,
        qty: "1",
        saleRate: "0",
        costRate: amount,
        status: "ACTIVE",
        remarks: [containerNo, driverName].filter(Boolean).join(" / ") || null,
      },
    });
  }

  revalidatePath("/documentation/container-transport-upload");
}

// D12 Job Download — simplified to branch-to-branch transfer only (the
// reference app's company-to-company transfer has no practical meaning in
// this single-company-per-clone architecture).
export async function transferJobBranch(bookingId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const branchId = String(formData.get("branchId") ?? "");
  if (!branchId) return;

  await prisma.booking.update({ where: { id: bookingId }, data: { branchId } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Booking",
    entityId: bookingId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: `Transferred to branch ${branchId}`,
  });

  revalidatePath("/documentation/job-download");
}
