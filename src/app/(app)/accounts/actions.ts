"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { nextVoucherNo } from "@/lib/documents/numbering";
import { postVoucherToGL, unpostVoucherFromGL } from "@/lib/accounts/gl";
import { slugFromJtmCode } from "@/lib/documents/voucherTypes";
import type { JtmCode, VoucherStatus } from "@/generated/prisma/client";

const INVOICE_TYPES: JtmCode[] = ["SALES_INVOICE", "PURCHASE_INVOICE"];

export async function createInvoiceVoucher(
  jtmCode: JtmCode,
  _prev: { error?: string } | undefined,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const bookingId = String(formData.get("bookingId") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  const chargeIds = formData.getAll("chargeIds").map(String);
  if (!bookingId || !currencyId || chargeIds.length === 0) {
    return { error: "Booking, currency, and at least one charge line are required." };
  }

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, companyId: session.companyId },
  });
  if (!booking) return { error: "Booking not found." };

  const sideField = jtmCode === "SALES_INVOICE" ? "saleVoucherId" : "costVoucherId";
  const rateField = jtmCode === "SALES_INVOICE" ? "saleRate" : "costRate";
  const orgId = jtmCode === "SALES_INVOICE" ? booking.clientOrgId : String(formData.get("orgId") ?? booking.clientOrgId);

  const charges = await prisma.bookingCharge.findMany({
    where: { id: { in: chargeIds }, bookingId, [sideField]: null },
  });
  if (charges.length === 0) {
    return { error: "Selected charges are no longer available (already invoiced?)." };
  }

  const amount = charges.reduce((sum, c) => sum + Number(c.qty) * Number(c[rateField as "saleRate" | "costRate"]), 0);
  const voucherNo = await nextVoucherNo(session.companyId, jtmCode);

  const voucher = await prisma.voucher.create({
    data: {
      companyId: session.companyId,
      branchId: session.branchId,
      createdById: session.userId,
      jtmCode,
      voucherNo,
      orgId,
      currencyId,
      amount,
    },
  });

  await prisma.bookingCharge.updateMany({
    where: { id: { in: charges.map((c) => c.id) } },
    data: { [sideField]: voucher.id },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Voucher",
    entityId: voucher.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath(`/bookings/${bookingId}`);
  redirect(`/accounts/vouchers/${slugFromJtmCode(jtmCode)}/${voucher.id}`);
}

export async function createSimpleVoucher(
  jtmCode: JtmCode,
  _prev: { error?: string } | undefined,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  if (INVOICE_TYPES.includes(jtmCode)) {
    return { error: "This voucher type requires a booking and charge lines." };
  }

  const orgId = String(formData.get("orgId") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  if (!orgId || !currencyId || !amount) {
    return { error: "Organization, currency, and amount are required." };
  }

  const voucherNo = await nextVoucherNo(session.companyId, jtmCode);
  const voucher = await prisma.voucher.create({
    data: {
      companyId: session.companyId,
      branchId: session.branchId,
      createdById: session.userId,
      jtmCode,
      voucherNo,
      orgId,
      currencyId,
      amount,
      remarks: String(formData.get("remarks") ?? "") || null,
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Voucher",
    entityId: voucher.id,
    action: "CREATE",
    changedById: session.userId,
  });

  redirect(`/accounts/vouchers/${slugFromJtmCode(jtmCode)}/${voucher.id}`);
}

export async function changeVoucherStatus(
  voucherId: string,
  pathname: string,
  _prev: { error?: string } | undefined,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const status = String(formData.get("status") ?? "") as VoucherStatus;
  if (!status) return;

  const current = await prisma.voucher.findFirst({ where: { id: voucherId, companyId: session.companyId } });
  if (!current) return { error: "Voucher not found." };

  if (status === "POSTED" && current.status !== "POSTED") {
    const result = await postVoucherToGL(session.companyId, voucherId);
    if (!result.ok) return { error: result.error };
  } else if (status !== "POSTED" && current.status === "POSTED") {
    await unpostVoucherFromGL(voucherId);
  }

  await prisma.voucher.update({ where: { id: voucherId }, data: { status } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Voucher",
    entityId: voucherId,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Status -> ${status}`,
  });

  revalidatePath(pathname);
}

// Plain-form variant of changeVoucherStatus for inline approve/reject
// buttons on list pages (e.g. Salespersonwise Invoice's "Change Status"
// column) - same signature shape as HR's decideLeaveRequest, since a
// Server Component list page can't use useActionState for multiple
// per-row forms the way the voucher detail page's Client Component does.
export async function quickChangeVoucherStatus(voucherId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const status = String(formData.get("status") ?? "") as VoucherStatus;
  if (!status) return;

  const current = await prisma.voucher.findFirst({ where: { id: voucherId, companyId: session.companyId } });
  if (!current) return;

  if (status === "POSTED" && current.status !== "POSTED") {
    const result = await postVoucherToGL(session.companyId, voucherId);
    if (!result.ok) return;
  } else if (status !== "POSTED" && current.status === "POSTED") {
    await unpostVoucherFromGL(voucherId);
  }

  await prisma.voucher.update({ where: { id: voucherId }, data: { status } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Voucher",
    entityId: voucherId,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Status -> ${status}`,
  });

  revalidatePath("/sales/reports/salespersonwise-invoice");
}

export async function allocateVoucher(
  paymentVoucherId: string,
  pathname: string,
  _prev: { error?: string } | undefined,
  formData: FormData
) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const invoiceVoucherId = String(formData.get("invoiceVoucherId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  if (!invoiceVoucherId || !amount || amount <= 0) {
    return { error: "Select an invoice and enter a positive amount." };
  }

  const [payment, invoice] = await Promise.all([
    prisma.voucher.findFirst({
      where: { id: paymentVoucherId, companyId: session.companyId },
      include: { allocationsMade: true },
    }),
    prisma.voucher.findFirst({
      where: { id: invoiceVoucherId, companyId: session.companyId },
      include: { allocationsReceived: true },
    }),
  ]);
  if (!payment || !invoice) return { error: "Voucher not found." };

  const unallocated = Number(payment.amount) - payment.allocationsMade.reduce((s, a) => s + Number(a.amount), 0);
  const outstanding = Number(invoice.amount) - invoice.allocationsReceived.reduce((s, a) => s + Number(a.amount), 0);

  if (amount > unallocated + 0.001) {
    return { error: `Only ${unallocated.toFixed(2)} unallocated on this voucher.` };
  }
  if (amount > outstanding + 0.001) {
    return { error: `Invoice only has ${outstanding.toFixed(2)} outstanding.` };
  }

  await prisma.voucherAllocation.upsert({
    where: { paymentVoucherId_invoiceVoucherId: { paymentVoucherId, invoiceVoucherId } },
    update: { amount: { increment: amount } },
    create: { paymentVoucherId, invoiceVoucherId, amount },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Voucher",
    entityId: paymentVoucherId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: `Allocated ${amount} to invoice ${invoice.voucherNo}`,
  });

  revalidatePath(pathname);
}

export async function deallocateVoucher(allocationId: string, pathname: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const allocation = await prisma.voucherAllocation.findFirst({
    where: { id: allocationId, paymentVoucher: { companyId: session.companyId } },
  });
  if (!allocation) return;

  await prisma.voucherAllocation.delete({ where: { id: allocationId } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Voucher",
    entityId: allocation.paymentVoucherId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: "Removed allocation",
  });

  revalidatePath(pathname);
}
