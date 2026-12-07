import { prisma } from "@/lib/prisma";
import type { Department } from "@/generated/prisma/client";

export type DashboardFilters = {
  companyId: string;
  department?: Department;
  branchId?: string;
  from?: Date;
  to?: Date;
};

function monthKey(d: Date) {
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
}

export async function getManagementDashboard(filters: DashboardFilters) {
  const where = {
    companyId: filters.companyId,
    ...(filters.department ? { department: filters.department } : {}),
    ...(filters.branchId ? { branchId: filters.branchId } : {}),
    ...(filters.from || filters.to
      ? {
          enquiryDate: {
            ...(filters.from ? { gte: filters.from } : {}),
            ...(filters.to ? { lte: filters.to } : {}),
          },
        }
      : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      quotations: true,
      charges: true,
      containers: { include: { containerType: true } },
    },
  });

  const quotationCount = bookings.reduce((sum, b) => sum + b.quotations.length, 0);

  const funnel = {
    enquiries: bookings.length,
    quoted: bookings.filter((b) => b.quotations.length > 0).length,
    booked: bookings.filter((b) => b.shipmentNo).length,
    jobbed: bookings.filter((b) => b.jobNo).length,
  };

  const tiles = {
    enquiries: bookings.length,
    quotations: quotationCount,
    shipments: funnel.booked,
    jobs: funnel.jobbed,
  };

  // Month-wise GP (per currency — mixing currencies would be misleading)
  const monthlyGP = new Map<string, Map<string, number>>();
  // Top customers by GP (per currency)
  const customerGP = new Map<string, { orgName: string; currency: string; gp: number }>();
  // Top customers by volume (TEU)
  const customerTEU = new Map<string, { orgName: string; teu: number }>();

  for (const b of bookings) {
    for (const c of b.charges) {
      const gp = Number(c.qty) * (Number(c.saleRate) - Number(c.costRate));
      const currencyId = c.currencyId;
      const mKey = monthKey(b.enquiryDate);
      if (!monthlyGP.has(mKey)) monthlyGP.set(mKey, new Map());
      const byCcy = monthlyGP.get(mKey)!;
      byCcy.set(currencyId, (byCcy.get(currencyId) ?? 0) + gp);

      const custKey = `${b.clientOrgId}:${currencyId}`;
      const entry = customerGP.get(custKey) ?? { orgName: b.clientOrg.name, currency: currencyId, gp: 0 };
      entry.gp += gp;
      customerGP.set(custKey, entry);
    }

    const teu = b.containers.reduce((sum, c) => sum + Number(c.containerType?.teu ?? 0), 0);
    if (teu > 0) {
      const entry = customerTEU.get(b.clientOrgId) ?? { orgName: b.clientOrg.name, teu: 0 };
      entry.teu += teu;
      customerTEU.set(b.clientOrgId, entry);
    }
  }

  // Resolve currency codes for display
  const currencyIds = new Set<string>();
  for (const byCcy of monthlyGP.values()) for (const ccyId of byCcy.keys()) currencyIds.add(ccyId);
  for (const v of customerGP.values()) currencyIds.add(v.currency);
  const currencies = await prisma.currency.findMany({ where: { id: { in: Array.from(currencyIds) } } });
  const currencyCode = new Map(currencies.map((c) => [c.id, c.code]));

  const monthlyGPRows = Array.from(monthlyGP.entries())
    .map(([month, byCcy]) => ({
      month,
      byCurrency: Array.from(byCcy.entries()).map(([ccyId, gp]) => ({
        currency: currencyCode.get(ccyId) ?? ccyId,
        gp,
      })),
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const topCustomersByGP = Array.from(customerGP.values())
    .map((c) => ({ orgName: c.orgName, currency: currencyCode.get(c.currency) ?? c.currency, gp: c.gp }))
    .sort((a, b) => b.gp - a.gp)
    .slice(0, 10);

  const topCustomersByVolume = Array.from(customerTEU.values())
    .sort((a, b) => b.teu - a.teu)
    .slice(0, 10);

  // Job month vs TEU
  const jobMonthTEU = new Map<string, number>();
  for (const b of bookings) {
    if (!b.jobNo || !b.jobDate) continue;
    const mKey = monthKey(b.jobDate);
    const teu = b.containers.reduce((sum, c) => sum + Number(c.containerType?.teu ?? 0), 0);
    jobMonthTEU.set(mKey, (jobMonthTEU.get(mKey) ?? 0) + teu);
  }
  const jobMonthTEURows = Array.from(jobMonthTEU.entries())
    .map(([month, teu]) => ({ month, teu }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // 04 M5's two confirmed chart types with no prior home: "No of Shipments
  // by department and month" and "No of Jobs by department and month".
  const shipmentsByDeptMonth = new Map<Department, Map<string, number>>();
  const jobsByDeptMonth = new Map<Department, Map<string, number>>();

  for (const b of bookings) {
    if (b.shipmentNo && b.shipmentDate) {
      const mKey = monthKey(b.shipmentDate);
      if (!shipmentsByDeptMonth.has(b.department)) shipmentsByDeptMonth.set(b.department, new Map());
      const byMonth = shipmentsByDeptMonth.get(b.department)!;
      byMonth.set(mKey, (byMonth.get(mKey) ?? 0) + 1);
    }
    if (b.jobNo && b.jobDate) {
      const mKey = monthKey(b.jobDate);
      if (!jobsByDeptMonth.has(b.department)) jobsByDeptMonth.set(b.department, new Map());
      const byMonth = jobsByDeptMonth.get(b.department)!;
      byMonth.set(mKey, (byMonth.get(mKey) ?? 0) + 1);
    }
  }

  function toDeptMonthRows(map: Map<Department, Map<string, number>>) {
    return Array.from(map.entries())
      .map(([department, byMonth]) => ({
        department,
        months: Array.from(byMonth.entries())
          .map(([month, count]) => ({ month, count }))
          .sort((a, b) => a.month.localeCompare(b.month)),
      }))
      .sort((a, b) => a.department.localeCompare(b.department));
  }

  const shipmentsByDeptMonthRows = toDeptMonthRows(shipmentsByDeptMonth);
  const jobsByDeptMonthRows = toDeptMonthRows(jobsByDeptMonth);

  return {
    tiles,
    funnel,
    monthlyGPRows,
    topCustomersByGP,
    topCustomersByVolume,
    jobMonthTEURows,
    shipmentsByDeptMonthRows,
    jobsByDeptMonthRows,
  };
}
