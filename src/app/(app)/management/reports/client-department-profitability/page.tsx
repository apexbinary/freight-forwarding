import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { computeProfitability } from "@/lib/reports/profitability";
import type { Department } from "@/generated/prisma/client";

// 04-reference-field-inventory.md M7a "Client Department Wise
// Profitability" (page 1404): filters Date Range (From/To), Client,
// Department. Columns (10 per page): Client, Department, P Sale, P Cost,
// P GP, P GP%, A Sale, A Cost, A GP, A GP%.
export default async function ClientDepartmentProfitabilityPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const clientOrgId = param(sp, "clientOrgId");
  const department = param(sp, "department");

  const clients = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
    orderBy: { name: "asc" },
  });

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobDate: { gte: from, lte: to },
      ...(clientOrgId ? { clientOrgId } : {}),
      ...(department ? { department: department as Department } : {}),
    },
    include: { clientOrg: true, charges: true },
  });

  const groupLabels = new Map<string, { client: string; department: string }>();
  for (const b of bookings) {
    groupLabels.set(`${b.clientOrgId}:${b.department}`, { client: b.clientOrg.name, department: b.department.replaceAll("_", " ") });
  }

  const profitability = computeProfitability(
    bookings,
    (b) => `${b.clientOrgId}:${b.department}`,
    (b) => b.clientOrg.name,
    (b) => b.charges
  );
  profitability.sort((a, b) => b.gp - a.gp);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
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

  const rows: SearchableRow[] = profitability.map((r) => {
    const labels = groupLabels.get(r.key)!;
    return {
      key: r.key,
      search: `${labels.client} ${labels.department}`,
      cells: {
        client: labels.client,
        department: labels.department,
        pSale: <span className="text-text-dim">{r.sale.toFixed(2)}</span>,
        pCost: <span className="text-text-dim">{r.cost.toFixed(2)}</span>,
        pGp: <span className="text-text-dim">{r.gp.toFixed(2)}</span>,
        pGpPct: <span className="text-text-dim">{r.gpPct !== null ? `${r.gpPct.toFixed(1)}%` : "—"}</span>,
        aSale: <span className="text-text-dim">{r.sale.toFixed(2)}</span>,
        aCost: <span className="text-text-dim">{r.cost.toFixed(2)}</span>,
        aGp: <span className="text-text-dim">{r.gp.toFixed(2)}</span>,
        aGpPct: <span className="text-text-dim">{r.gpPct !== null ? `${r.gpPct.toFixed(1)}%` : "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Client Department Wise Profitability</h1>
      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), clientOrgId, department }}
      />
      <SearchableTable
        columns={[
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "pSale", label: "P Sale" },
          { key: "pCost", label: "P Cost" },
          { key: "pGp", label: "P GP" },
          { key: "pGpPct", label: "P GP%" },
          { key: "aSale", label: "A Sale" },
          { key: "aCost", label: "A Cost" },
          { key: "aGp", label: "A GP" },
          { key: "aGpPct", label: "A GP%" },
        ]}
        rows={rows}
        emptyMessage="No bookings match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
