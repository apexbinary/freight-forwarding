import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { computeProfitability } from "@/lib/reports/profitability";

// 04-reference-field-inventory.md M7 "Salesperson Profitability Report"
// (page 1405, tile "Salesman Profitability"): filters Date Range, From, To,
// Created Branch, Salesperson. Columns (plus a total row): Branch,
// Salesperson, P Sale, P Cost, P GP, P GP%, A Sale, A Cost, A GP, A GP%.
export default async function SalesmanProfitabilityPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const salesPersonId = param(sp, "salesPersonId");

  const [branches, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobDate: { gte: from, lte: to },
      ...(branchId ? { branchId } : {}),
      ...(salesPersonId ? { salesPersonId } : {}),
    },
    include: { branch: true, salesPerson: true, charges: true },
  });

  const groupLabels = new Map<string, { branch: string; salesperson: string }>();
  for (const b of bookings) {
    const key = `${b.branchId}:${b.salesPersonId ?? "unassigned"}`;
    groupLabels.set(key, { branch: b.branch.name, salesperson: b.salesPerson?.displayName ?? "Unassigned" });
  }

  const profitability = computeProfitability(
    bookings,
    (b) => `${b.branchId}:${b.salesPersonId ?? "unassigned"}`,
    (b) => b.branch.name,
    (b) => b.charges
  );
  profitability.sort((a, b) => b.gp - a.gp);

  const totals = profitability.reduce(
    (acc, r) => ({ sale: acc.sale + r.sale, cost: acc.cost + r.cost, gp: acc.gp + r.gp }),
    { sale: 0, cost: 0, gp: 0 }
  );

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  const rows: SearchableRow[] = profitability.map((r) => {
    const labels = groupLabels.get(r.key)!;
    return {
      key: r.key,
      search: `${labels.branch} ${labels.salesperson}`,
      cells: {
        branch: labels.branch,
        salesperson: labels.salesperson,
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
      <h1 className="mb-4 text-lg font-semibold text-text">Salesperson Profitability Report</h1>
      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, salesPersonId }}
      />
      <SearchableTable
        columns={[
          { key: "branch", label: "Branch" },
          { key: "salesperson", label: "Salesperson" },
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
