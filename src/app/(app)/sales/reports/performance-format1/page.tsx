import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

function money(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function monthLabel(d: Date) {
  return `${d.toLocaleString("en-US", { month: "short" }).toUpperCase()}-${d.getFullYear()}`;
}

// 04 Reports-Sales "Salesperson Performance Format1": pivoted by
// Department x Month-Year, grouped under a Salesperson control break.
export default async function SalespersonPerformanceFormat1Page({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const dateColumn = dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";
  const fromParam = param(sp, "from");
  const toParam = param(sp, "to");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const from = fromParam ? new Date(fromParam) : defaultFrom;
  const to = toParam ? new Date(`${toParam}T23:59:59.999`) : now;

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    salesPersonId: { not: null },
    [dateColumn]: { gte: from, lte: to },
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { salesPerson: true, containers: true, charges: true },
  });

  type Row = { department: Department; month: string; gWeight: number; volume: number; sale: number; gp: number };
  const bySalesperson = new Map<string, { name: string; rows: Map<string, Row> }>();

  for (const b of bookings) {
    const anchor = dateColumn === "shipmentDate" ? b.shipmentDate : b.jobDate;
    if (!anchor || !b.salesPersonId) continue;
    const month = monthLabel(anchor);
    const key = `${b.department}:${month}`;
    const spEntry = bySalesperson.get(b.salesPersonId) ?? { name: b.salesPerson!.displayName, rows: new Map() };
    const row = spEntry.rows.get(key) ?? { department: b.department, month, gWeight: 0, volume: 0, sale: 0, gp: 0 };
    row.gWeight += sum(b.containers.map((c) => c.grossWeight));
    row.volume += sum(b.containers.map((c) => c.volume));
    const sale = sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
    const cost = sum(b.charges.map((c) => Number(c.qty) * Number(c.costRate)));
    row.sale += sale;
    row.gp += sale - cost;
    spEntry.rows.set(key, row);
    bySalesperson.set(b.salesPersonId, spEntry);
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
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
      <h1 className="mb-4 text-lg font-semibold text-text">Salesperson Performance Format1</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ dateField, from: fromParam, to: toParam, salesPersonId, department }} />

      {bySalesperson.size === 0 ? (
        <p className="px-3 py-6 text-center text-text-faint">No shipments match this filter — try widening the date range.</p>
      ) : (
        <div className="flex flex-col gap-8">
          {Array.from(bySalesperson.entries()).map(([spId, { name, rows }]) => (
            <div key={spId}>
              <h2 className="mb-2 text-sm font-semibold text-text">Salesperson: {name}</h2>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-bg-1 text-text-dim">
                    <tr>
                      <th className="px-3 py-2 font-medium">Department</th>
                      <th className="px-3 py-2 font-medium">Monthly Yearly</th>
                      <th className="px-3 py-2 text-right font-medium">G.Weight</th>
                      <th className="px-3 py-2 text-right font-medium">Volume</th>
                      <th className="px-3 py-2 text-right font-medium">P.Sale (INR)</th>
                      <th className="px-3 py-2 text-right font-medium">P.GP (INR)</th>
                      <th className="px-3 py-2 text-right font-medium">P.GP%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from(rows.values()).map((r) => (
                      <tr key={`${r.department}:${r.month}`} className="border-t border-border-soft">
                        <td className="px-3 py-2 text-text-dim">{r.department.replaceAll("_", " ")}</td>
                        <td className="px-3 py-2 text-text-dim">{r.month}</td>
                        <td className="px-3 py-2 text-right text-text-dim">{money(r.gWeight)}</td>
                        <td className="px-3 py-2 text-right text-text-dim">{money(r.volume)}</td>
                        <td className="px-3 py-2 text-right text-text-dim">{money(r.sale)}</td>
                        <td className="px-3 py-2 text-right text-text-dim">{money(r.gp)}</td>
                        <td className="px-3 py-2 text-right text-text-dim">{r.sale ? `${((r.gp / r.sale) * 100).toFixed(2)}%` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
