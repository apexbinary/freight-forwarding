import type { JtmCode } from "@/generated/prisma/client";

export const VOUCHER_TYPE_SLUGS: Record<string, JtmCode> = {
  "sales-invoice": "SALES_INVOICE",
  "purchase-invoice": "PURCHASE_INVOICE",
  "receipt-voucher": "RECEIPT_VOUCHER",
  "payment-voucher": "PAYMENT_VOUCHER",
};

export const VOUCHER_TYPE_LABELS: Record<JtmCode, string> = {
  SALES_INVOICE: "Sales Invoice",
  PURCHASE_INVOICE: "Purchase Invoice",
  RECEIPT_VOUCHER: "Receipt Voucher",
  PAYMENT_VOUCHER: "Payment Voucher",
};

export const INVOICE_TYPES: JtmCode[] = ["SALES_INVOICE", "PURCHASE_INVOICE"];

export function jtmCodeFromSlug(slug: string): JtmCode | undefined {
  return VOUCHER_TYPE_SLUGS[slug];
}

export function slugFromJtmCode(code: JtmCode): string {
  return Object.entries(VOUCHER_TYPE_SLUGS).find(([, v]) => v === code)?.[0] ?? code.toLowerCase();
}
