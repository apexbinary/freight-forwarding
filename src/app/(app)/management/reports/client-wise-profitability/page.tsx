import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { computeProfitability } from "@/lib/reports/profitability";

// 04-reference-field-inventory.md M7 "Client Wise Profitability"
// (page CUSTOMER_PROFITABILITY): filters Date Range, From, To, Client.
// Columns: Client, P Sale, P Cost, P GP, P GP%, A Sale, A Cost, A GP, A GP%.
export default async function ClientWiseProfitabilityPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const clientOrgId = param(sp, "clientOrgId");

  const clients = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
    orderBy: { name: "asc" },
  });

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobDate: { gte: from, lte: to },
      ...(clientOrgId ? { clientOrgId } : {}),
    },
    include: { clientOrg: true, charges: true },
  });

  const profitability = computeProfitability(
    bookings,
    (b) => b.clientOrgId,
    (b) => b.clientOrg.name,
    (b) => b.charges
  );
  profitability.sort((a, b) => b.gp - a.gp);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  const rows: SearchableRow[] = profitability.map((r) => ({
    key: r.key,
    search: r.label,
    cells: {
      client: r.label,
      pSale: <span className="text-text-dim">{r.sale.toFixed(2)}</span>,
      pCost: <span className="text-text-dim">{r.cost.toFixed(2)}</span>,
      pGp: <span className="text-text-dim">{r.gp.toFixed(2)}</span>,
      pGpPct: <span className="text-text-dim">{r.gpPct !== null ? `${r.gpPct.toFixed(1)}%` : "—"}</span>,
      aSale: <span className="text-text-dim">{r.sale.toFixed(2)}</span>,
      aCost: <span className="text-text-dim">{r.cost.toFixed(2)}</span>,
      aGp: <span className="text-text-dim">{r.gp.toFixed(2)}</span>,
      aGpPct: <span className="text-text-dim">{r.gpPct !== null ? `${r.gpPct.toFixed(1)}%` : "—"}</span>,
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Client Wise Profitability</h1>
      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), clientOrgId }}
      />
      <SearchableTable
        columns={[
          { key: "client", label: "Client" },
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
