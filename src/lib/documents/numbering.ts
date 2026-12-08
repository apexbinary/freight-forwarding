import { prisma } from "@/lib/prisma";
import type { JtmCode } from "@/generated/prisma/client";

function format(prefix: string, count: number) {
  const yy = new Date().getFullYear().toString().slice(-2);
  const seq = (count + 1).toString().padStart(5, "0");
  return `${prefix}${yy}${seq}`;
}

export async function nextEnquiryNo(companyId: string) {
  const count = await prisma.booking.count({ where: { companyId } });
  return format("ENQ", count);
}

export async function nextShipmentNo(companyId: string) {
  const count = await prisma.booking.count({ where: { companyId, shipmentNo: { not: null } } });
  return format("SHP", count);
}

export async function nextJobNo(companyId: string) {
  const count = await prisma.booking.count({ where: { companyId, jobNo: { not: null } } });
  return format("JOB", count);
}

export async function nextQuoteNo(companyId: string) {
  const count = await prisma.quotation.count({ where: { companyId } });
  return format("QTN", count);
}

const VOUCHER_PREFIX: Record<JtmCode, string> = {
  SALES_INVOICE: "SIN",
  PURCHASE_INVOICE: "PIN",
  RECEIPT_VOUCHER: "RCT",
  PAYMENT_VOUCHER: "PAY",
};

export async function nextVoucherNo(companyId: string, jtmCode: JtmCode) {
  const count = await prisma.voucher.count({ where: { companyId, jtmCode } });
  return format(VOUCHER_PREFIX[jtmCode], count);
}

export async function nextPaymentRequestNo(companyId: string) {
  const count = await prisma.paymentRequest.count({ where: { companyId } });
  return format("PRQ", count);
}
