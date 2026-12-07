import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import type { Department, Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ETD", label: "ETD" },
  { value: "ETA", label: "ETA" },
];

const METRIC_ROWS = ["SHIPMENTS", "REVENUE", "GP", "GP%"] as const;
const METRIC_LABELS: Record<(typeof METRIC_ROWS)[number], string> = {
  SHIPMENTS: "1. SHIPMENTS",
  REVENUE: "2. REVENUE",
  GP: "3. GP",
  "GP%": "4. GP%",
};

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// Enumerates every month between from/to inclusive, capped to keep the
// pivot grid readable — the reference app's own example showed a single
// month's column (04: "value columns by month (example: 2026-12)"). When
// the requested range is wider than the cap, anchors on the most recent
// `cap` months (ending at `to`) rather than the oldest, so a wide range
// doesn't silently hide the data closest to "now".
function monthRange(from: Date, to: Date, cap = 24): string[] {
  const start = new Date(from.getFullYear(), from.getMonth(), 1);
  const end = new Date(to.getFullYear(), to.getMonth(), 1);
  const totalMonths = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
  const cursor = totalMonths > cap ? new Date(end.getFullYear(), end.getMonth() - (cap - 1), 1) : start;

  const months: string[] = [];
  while (cursor <= end && months.length < cap) {
    months.push(monthKey(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
}

// 04-reference-field-inventory.md M7 "Departmentwise Monthwise Summary"
// (page 1431): filters Date Range (dropdown: Job Date (default), ETD,
// ETA), From Date, To Date, Branch, Job No, Department. Pivot: row
// Department x Type of Value (SHIPMENTS, REVENUE, GP, GP%), column per
// month in range plus TOTAL MONTH.
export default async function DepartmentwiseMonthwiseSummaryPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const dateColumn = dateField === "ETD" ? "etd" : dateField === "ETA" ? "eta" : "jobDate";
  const from = param(sp, "from");
  const to = param(sp, "to");
  const branchId = param(sp, "branchId");
  const jobNo = param(sp, "jobNo");
  const department = param(sp, "department");

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const fromDate = from ? new Date(from) : defaultFrom;
  const toDate = to ? new Date(`${to}T23:59:59.999`) : now;

  const branches = await prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    [dateColumn]: { gte: fromDate, lte: toDate },
    ...(branchId ? { branchId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(department ? { department: department as Department } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    select: { department: true, jobDate: true, etd: true, eta: true, charges: { select: { qty: true, saleRate: true, costRate: true } } },
  });

  const months = monthRange(fromDate, toDate);
  const monthSet = new Set(months);
  const truncated = months.length > 0 && (monthKey(fromDate) < months[0] || monthKey(toDate) > months[months.length - 1]);

  type Cell = { shipments: number; sale: number; cost: number };
  const grid = new Map<string, Cell>(); // key: `${department}:${month}`
  const departmentsWithVisibleData = new Set<Department>();

  for (const b of bookings) {
    const anchor = dateColumn === "etd" ? b.etd : dateColumn === "eta" ? b.eta : b.jobDate;
    if (!anchor) continue;
    const month = monthKey(anchor);
    if (monthSet.has(month)) departmentsWithVisibleData.add(b.department);
    const key = `${b.department}:${month}`;
    const cell = grid.get(key) ?? { shipments: 0, sale: 0, cost: 0 };
    cell.shipments += 1;
    for (const c of b.charges) {
      cell.sale += Number(c.qty) * Number(c.saleRate);
      cell.cost += Number(c.qty) * Number(c.costRate);
    }
    grid.set(key, cell);
  }

  const departments = Array.from(departmentsWithVisibleData).sort();

  function cellFor(dept: Department, month: string): Cell {
    return grid.get(`${dept}:${month}`) ?? { shipments: 0, sale: 0, cost: 0 };
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "text", name: "jobNo", label: "Job No" },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Departmentwise Monthwise Summary</h1>
      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ dateField, from, to, branchId, jobNo, department }}
      />
      {truncated && (
        <p className="mb-3 text-xs text-text-faint">
          Showing the most recent {months.length} months ({months[0]}–{months[months.length - 1]}) — narrow the date range to see earlier months.
        </p>
      )}
      {departments.length === 0 ? (
        <p className="px-3 py-6 text-center text-text-faint">No bookings match this filter — try widening the date range.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-1 text-text-dim">
              <tr>
                <th className="px-3 py-2 font-medium">Department</th>
                <th className="px-3 py-2 font-medium">Type of Value</th>
                {months.map((m) => (
                  <th key={m} className="px-3 py-2 text-right font-medium">
                    {m}
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-medium">TOTAL MONTH</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((dept) =>
                METRIC_ROWS.map((metric, i) => {
                  const perMonth = months.map((m) => cellFor(dept, m));
                  const totalShipments = perMonth.reduce((s, c) => s + c.shipments, 0);
                  const totalSale = perMonth.reduce((s, c) => s + c.sale, 0);
                  const totalCost = perMonth.reduce((s, c) => s + c.cost, 0);
                  const totalGp = totalSale - totalCost;

                  function valueFor(c: Cell): string {
                    switch (metric) {
                      case "SHIPMENTS":
                        return c.shipments ? String(c.shipments) : "—";
                      case "REVENUE":
                        return c.sale ? c.sale.toFixed(2) : "—";
                      case "GP":
                        return c.sale || c.cost ? (c.sale - c.cost).toFixed(2) : "—";
                      case "GP%":
                        return c.sale ? `${(((c.sale - c.cost) / c.sale) * 100).toFixed(1)}%` : "—";
                    }
                  }
                  function totalValue(): string {
                    switch (metric) {
                      case "SHIPMENTS":
                        return totalShipments ? String(totalShipments) : "—";
                      case "REVENUE":
                        return totalSale ? totalSale.toFixed(2) : "—";
                      case "GP":
                        return totalGp.toFixed(2);
                      case "GP%":
                        return totalSale ? `${((totalGp / totalSale) * 100).toFixed(1)}%` : "—";
                    }
                  }

                  return (
                    <tr key={`${dept}:${metric}`} className="border-t border-border-soft">
                      {i === 0 && (
                        <td className="px-3 py-2 font-medium text-text" rowSpan={METRIC_ROWS.length}>
                          {dept.replaceAll("_", " ")}
                        </td>
                      )}
                      <td className="px-3 py-2 text-text-dim">{METRIC_LABELS[metric]}</td>
                      {perMonth.map((c, idx) => (
                        <td key={idx} className="px-3 py-2 text-right text-text-dim">
                          {valueFor(c)}
                        </td>
                      ))}
                      <td className="px-3 py-2 text-right font-medium text-text">{totalValue()}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
