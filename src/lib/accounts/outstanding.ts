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

export type AgingBuckets = {
  osTotal: number;
  os0to30: number;
  os31to60: number;
  os61to90: number;
  os91to120: number;
  os121to150: number;
  os151above: number;
};

function emptyBuckets(): AgingBuckets {
  return { osTotal: 0, os0to30: 0, os31to60: 0, os61to90: 0, os91to120: 0, os121to150: 0, os151above: 0 };
}

function addToBucket(buckets: AgingBuckets, outstanding: number, days: number) {
  buckets.osTotal += outstanding;
  if (days <= 30) buckets.os0to30 += outstanding;
  else if (days <= 60) buckets.os31to60 += outstanding;
  else if (days <= 90) buckets.os61to90 += outstanding;
  else if (days <= 120) buckets.os91to120 += outstanding;
  else if (days <= 150) buckets.os121to150 += outstanding;
  else buckets.os151above += outstanding;
}

// Open invoices of one type, aged as of `asOf` and grouped by organization —
// shared by the Accounts Receivable/Payable Report sub-reports (04 M6) and
// Management Dashboard Reports' per-row Client O/S columns on the main grid.
export async function getAgingByOrganization(
  companyId: string,
  invoiceType: JtmCode,
  asOf: Date = new Date(),
  filters?: { coaId?: string; branchId?: string; controllingBranchId?: string; salesPersonId?: string; orgId?: string }
) {
  const invoices = await prisma.voucher.findMany({
    where: {
      companyId,
      jtmCode: invoiceType,
      status: { not: "CANCELLED" },
      ...(filters?.coaId ? { coaId: filters.coaId } : {}),
      ...(filters?.branchId ? { branchId: filters.branchId } : {}),
      ...(filters?.controllingBranchId ? { controllingBranchId: filters.controllingBranchId } : {}),
      ...(filters?.orgId ? { orgId: filters.orgId } : {}),
      ...(filters?.salesPersonId ? { booking: { salesPersonId: filters.salesPersonId } } : {}),
    },
    include: { allocationsReceived: true, org: true },
  });

  const byOrg = new Map<string, { org: (typeof invoices)[number]["org"]; buckets: AgingBuckets }>();
  for (const inv of invoices) {
    const allocated = inv.allocationsReceived.reduce((sum, a) => sum + Number(a.amount), 0);
    const outstanding = Number(inv.amount) - allocated;
    if (outstanding <= 0.001) continue;
    const days = Math.floor((asOf.getTime() - inv.voucherDate.getTime()) / 86400000);
    const entry = byOrg.get(inv.orgId) ?? { org: inv.org, buckets: emptyBuckets() };
    addToBucket(entry.buckets, outstanding, days);
    byOrg.set(inv.orgId, entry);
  }
  return byOrg;
}

export async function getUnallocatedAmount(voucherId: string) {
  const voucher = await prisma.voucher.findUniqueOrThrow({
    where: { id: voucherId },
    include: { allocationsMade: true },
  });
  const allocated = voucher.allocationsMade.reduce((sum, a) => sum + Number(a.amount), 0);
  return Number(voucher.amount) - allocated;
}
