import { prisma } from "@/lib/prisma";
import type { JtmCode } from "@/generated/prisma/client";

const INVOICE_TYPES: JtmCode[] = ["SALES_INVOICE", "PURCHASE_INVOICE"];

// Open invoices for an organization, with outstanding = amount - sum(allocations).
export async function getOpenInvoices(companyId: string, orgId: string, invoiceType: JtmCode) {
  if (!INVOICE_TYPES.includes(invoiceType)) return [];

  const invoices = await prisma.voucher.findMany({
    where: { companyId, orgId, jtmCode: invoiceType, status: { not: "CANCELLED" } },
    include: { allocationsReceived: true, currency: true },
    orderBy: { voucherDate: "asc" },
  });

  return invoices
    .map((inv) => {
      const allocated = inv.allocationsReceived.reduce((sum, a) => sum + Number(a.amount), 0);
      return { ...inv, outstanding: Number(inv.amount) - allocated };
    })
    .filter((inv) => inv.outstanding > 0.001);
}

export async function getUnallocatedAmount(voucherId: string) {
  const voucher = await prisma.voucher.findUniqueOrThrow({
    where: { id: voucherId },
    include: { allocationsMade: true },
  });
  const allocated = voucher.allocationsMade.reduce((sum, a) => sum + Number(a.amount), 0);
  return Number(voucher.amount) - allocated;
}
