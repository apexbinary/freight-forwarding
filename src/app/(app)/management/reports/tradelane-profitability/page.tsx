import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { computeProfitability } from "@/lib/reports/profitability";

// 04-reference-field-inventory.md M7 "TradeLane Profitability" (page
// TRADELANE_PROFITABILITY): filters Date Range, From, To, POR (default
// All), POF (default All, corrected from an earlier misread of "POD").
// Columns (plus a total row): POR, POD, P Sale, P Cost, P GP, P GP%, A Sale,
// A Cost, A GP, A GP%. ("POD" is the confirmed second column label even
// though the filter is POF — kept as given, not reconciled.)
export default async function TradeLaneProfitabilityPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const porId = param(sp, "porId");
  const pofId = param(sp, "pofId");

  const locations = await prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { code: "asc" } });

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobDate: { gte: from, lte: to },
      ...(porId ? { porId } : {}),
      ...(pofId ? { pofId } : {}),
    },
    include: { por: true, pof: true, charges: true },
  });

  const groupLabels = new Map<string, { por: string; pof: string }>();
  for (const b of bookings) {
    const key = `${b.porId ?? "none"}:${b.pofId ?? "none"}`;
    groupLabels.set(key, { por: b.por?.code ?? "—", pof: b.pof?.code ?? "—" });
  }

  const profitability = computeProfitability(
    bookings,
    (b) => `${b.porId ?? "none"}:${b.pofId ?? "none"}`,
    (b) => b.por?.code ?? "—",
    (b) => b.charges
  );
  profitability.sort((a, b) => b.gp - a.gp);

  const totals = profitability.reduce(
    (acc, r) => ({ sale: acc.sale + r.sale, cost: acc.cost + r.cost, gp: acc.gp + r.gp }),
    { sale: 0, cost: 0, gp: 0 }
  );

  const fields: FilterFieldDef[] = [
    { type: "select", name: "porId", label: "POR", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "pofId", label: "POF", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
  ];

  const rows: SearchableRow[] = profitability.map((r) => {
    const labels = groupLabels.get(r.key)!;
    return {
      key: r.key,
      search: `${labels.por} ${labels.pof}`,
      cells: {
        por: labels.por,
        pod: labels.pof,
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
      <h1 className="mb-4 text-lg font-semibold text-text">TradeLane Profitability</h1>
      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), porId, pofId }} />
      <SearchableTable
        columns={[
          { key: "por", label: "POR" },
          { key: "pod", label: "POD" },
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
        footer={
          rows.length > 0 ? (
            <tfoot>
              <tr className="border-t border-border bg-bg-1 font-medium text-text">
                <td className="px-3 py-2" colSpan={2}>
                  Total
                </td>
                <td className="px-3 py-2">{totals.sale.toFixed(2)}</td>
                <td className="px-3 py-2">{totals.cost.toFixed(2)}</td>
                <td className="px-3 py-2">{totals.gp.toFixed(2)}</td>
                <td className="px-3 py-2">{totals.sale ? `${((totals.gp / totals.sale) * 100).toFixed(1)}%` : "—"}</td>
                <td className="px-3 py-2">{totals.sale.toFixed(2)}</td>
                <td className="px-3 py-2">{totals.cost.toFixed(2)}</td>
                <td className="px-3 py-2">{totals.gp.toFixed(2)}</td>
                <td className="px-3 py-2">{totals.sale ? `${((totals.gp / totals.sale) * 100).toFixed(1)}%` : "—"}</td>
              </tr>
            </tfoot>
          ) : undefined
        }
      />
    </div>
  );
}
