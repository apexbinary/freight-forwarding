import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getManagementDashboard } from "@/lib/management/dashboard";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department } from "@/generated/prisma/client";

const DEPARTMENTS: Department[] = [
  "AIR_EXPORT",
  "AIR_IMPORT",
  "LCL_EXPORT",
  "LCL_IMPORT",
  "SEA_EXPORT_FCL",
  "SEA_IMPORT_FCL",
  "TRANSPORTATION",
];

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-bg-1 p-4">
      <div className="text-2xl font-semibold text-text">{value}</div>
      <div className="text-sm text-text-dim">{label}</div>
    </div>
  );
}

function Bar({ label, value, max, formatted }: { label: string; value: number; max: number; formatted: string }) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="w-40 shrink-0 truncate text-sm text-text-dim" title={label}>
        {label}
      </div>
      <div className="flex-1 rounded-sm bg-bg-2">
        <div
          className="h-2.5 rounded-sm bg-accent"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="w-28 shrink-0 text-right text-sm text-text">{formatted}</div>
    </div>
  );
}

export default async function ManagementDashboardPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const department = param(sp, "department");
  const branchId = param(sp, "branchId");
  const from = param(sp, "from");
  const to = param(sp, "to");

  const session = await getSession();
  if (!session) return null;

  const branches = await prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });

  const data = await getManagementDashboard({
    companyId: session.companyId,
    department: department ? (department as Department) : undefined,
    branchId: branchId || undefined,
    from: from ? new Date(from) : undefined,
    to: to ? new Date(`${to}T23:59:59.999`) : undefined,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "department", label: "Department", options: DEPARTMENTS.map((d) => ({ value: d, label: d.replaceAll("_", " ") })) },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
  ];

  const funnelMax = data.funnel.enquiries || 1;
  const gpByCurrency = new Map<string, { month: string; gp: number }[]>();
  for (const row of data.monthlyGPRows) {
    for (const { currency, gp } of row.byCurrency) {
      if (!gpByCurrency.has(currency)) gpByCurrency.set(currency, []);
      gpByCurrency.get(currency)!.push({ month: row.month, gp });
    }
  }

  const maxGPByCustomer = Math.max(1, ...data.topCustomersByGP.map((c) => c.gp));
  const maxTEUByCustomer = Math.max(1, ...data.topCustomersByVolume.map((c) => c.teu));
  const maxJobTEU = Math.max(1, ...data.jobMonthTEURows.map((r) => r.teu));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Management Dashboard</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, department, branchId }} />

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Enquiries" value={data.tiles.enquiries} />
        <StatTile label="Quotations" value={data.tiles.quotations} />
        <StatTile label="Shipments" value={data.tiles.shipments} />
        <StatTile label="Jobs" value={data.tiles.jobs} />
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-text">Enquiry → Quote → Booking → Job Funnel</h2>
        <div className="max-w-xl space-y-2">
          <Bar label="Enquiries" value={data.funnel.enquiries} max={funnelMax} formatted={String(data.funnel.enquiries)} />
          <Bar label="Quoted" value={data.funnel.quoted} max={funnelMax} formatted={String(data.funnel.quoted)} />
          <Bar label="Booked (Shipment)" value={data.funnel.booked} max={funnelMax} formatted={String(data.funnel.booked)} />
          <Bar label="Job Created" value={data.funnel.jobbed} max={funnelMax} formatted={String(data.funnel.jobbed)} />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-text">Month-wise GP</h2>
        {gpByCurrency.size === 0 && <p className="text-sm text-text-faint">No charges yet.</p>}
        <div className="flex flex-col gap-6">
          {Array.from(gpByCurrency.entries()).map(([currency, rows]) => {
            const max = Math.max(1, ...rows.map((r) => Math.abs(r.gp)));
            return (
              <div key={currency} className="max-w-xl">
                <div className="mb-2 text-xs font-semibold uppercase text-text-faint">{currency}</div>
                <div className="space-y-2">
                  {rows.map((r) => (
                    <Bar key={r.month} label={r.month} value={r.gp} max={max} formatted={r.gp.toFixed(2)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mb-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-text">Top 10 Customers by GP</h2>
          {data.topCustomersByGP.length === 0 && <p className="text-sm text-text-faint">No data yet.</p>}
          <div className="space-y-2">
            {data.topCustomersByGP.map((c, i) => (
              <Bar
                key={i}
                label={c.orgName}
                value={c.gp}
                max={maxGPByCustomer}
                formatted={`${c.currency} ${c.gp.toFixed(2)}`}
              />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-text">Top 10 Customers by Volume (TEU)</h2>
          {data.topCustomersByVolume.length === 0 && <p className="text-sm text-text-faint">No data yet.</p>}
          <div className="space-y-2">
            {data.topCustomersByVolume.map((c, i) => (
              <Bar key={i} label={c.orgName} value={c.teu} max={maxTEUByCustomer} formatted={c.teu.toFixed(2)} />
            ))}
          </div>
        </section>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-text">Job Month vs TEUs</h2>
        {data.jobMonthTEURows.length === 0 && <p className="text-sm text-text-faint">No jobs yet.</p>}
        <div className="max-w-xl space-y-2">
          {data.jobMonthTEURows.map((r) => (
            <Bar key={r.month} label={r.month} value={r.teu} max={maxJobTEU} formatted={r.teu.toFixed(2)} />
          ))}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-text">No of Shipments by Department and Month</h2>
          {data.shipmentsByDeptMonthRows.length === 0 && <p className="text-sm text-text-faint">No shipments yet.</p>}
          <div className="flex flex-col gap-6">
            {data.shipmentsByDeptMonthRows.map((row) => {
              const max = Math.max(1, ...row.months.map((m) => m.count));
              return (
                <div key={row.department} className="max-w-xl">
                  <div className="mb-2 text-xs font-semibold uppercase text-text-faint">{row.department.replaceAll("_", " ")}</div>
                  <div className="space-y-2">
                    {row.months.map((m) => (
                      <Bar key={m.month} label={m.month} value={m.count} max={max} formatted={String(m.count)} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-text">No of Jobs by Department and Month</h2>
          {data.jobsByDeptMonthRows.length === 0 && <p className="text-sm text-text-faint">No jobs yet.</p>}
          <div className="flex flex-col gap-6">
            {data.jobsByDeptMonthRows.map((row) => {
              const max = Math.max(1, ...row.months.map((m) => m.count));
              return (
                <div key={row.department} className="max-w-xl">
                  <div className="mb-2 text-xs font-semibold uppercase text-text-faint">{row.department.replaceAll("_", " ")}</div>
                  <div className="space-y-2">
                    {row.months.map((m) => (
                      <Bar key={m.month} label={m.month} value={m.count} max={max} formatted={String(m.count)} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
