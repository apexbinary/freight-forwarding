import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { computeProfitability } from "@/lib/reports/profitability";
import type { Department } from "@/generated/prisma/client";

const TOP_N_DIMENSIONS = ["CLIENT", "DEPARTMENT", "JOB"] as const;
type TopNDimension = (typeof TOP_N_DIMENSIONS)[number];

// TODO(04): "Display Record" options beyond the default (10) aren't given.
const DISPLAY_RECORD_OPTIONS = ["10", "25", "50", "100"];

// 04-reference-field-inventory.md M7 "Top-N Report" (page "Top N"): filters
// Date Range, From, To, Top N (dropdown, default Client), Department, Job,
// Display Record (default 10). Only "Top N = Client" was run with data in
// the reference app; columns were confirmed as Client, P Sale, P Cost,
// P GP, P GP%, A Sale, A Cost, A GP, A GP% — the same shape is reused here
// for the Department/Job dimensions (just the leading column changes),
// since 04 doesn't suggest the column set itself differs by dimension.
export default async function TopNReportPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const topN = (TOP_N_DIMENSIONS as readonly string[]).includes(param(sp, "topN") ?? "")
    ? (param(sp, "topN") as TopNDimension)
    : "CLIENT";
  const department = param(sp, "department");
  const jobNo = param(sp, "jobNo");
  const displayRecord = Number.parseInt(param(sp, "displayRecord") ?? "10", 10) || 10;

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobDate: { gte: from, lte: to },
      ...(department ? { department: department as Department } : {}),
      ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    },
    include: { clientOrg: true, charges: true },
  });

  const groupLabels = new Map<string, string>();
  const keyOf =
    topN === "CLIENT"
      ? (b: (typeof bookings)[number]) => b.clientOrgId
      : topN === "DEPARTMENT"
      ? (b: (typeof bookings)[number]) => b.department
      : (b: (typeof bookings)[number]) => b.id;
  const labelOf =
    topN === "CLIENT"
      ? (b: (typeof bookings)[number]) => b.clientOrg.name
      : topN === "DEPARTMENT"
      ? (b: (typeof bookings)[number]) => b.department.replaceAll("_", " ")
      : (b: (typeof bookings)[number]) => b.jobNo ?? b.enquiryNo;
  for (const b of bookings) groupLabels.set(keyOf(b), labelOf(b));

  const profitability = computeProfitability(bookings, keyOf, labelOf, (b) => b.charges);
  profitability.sort((a, b) => b.gp - a.gp);
  const topRows = profitability.slice(0, displayRecord);

  const fields: FilterFieldDef[] = [
    {
      type: "select",
      name: "topN",
      label: "Top N",
      options: [
        { value: "CLIENT", label: "Client" },
        { value: "DEPARTMENT", label: "Department" },
        { value: "JOB", label: "Job" },
      ],
    },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
    { type: "text", name: "jobNo", label: "Job" },
    { type: "select", name: "displayRecord", label: "Display Record", options: DISPLAY_RECORD_OPTIONS.map((n) => ({ value: n, label: n })) },
  ];

  const dimensionLabel = topN === "CLIENT" ? "Client" : topN === "DEPARTMENT" ? "Department" : "Job";

  const rows: SearchableRow[] = topRows.map((r) => ({
    key: r.key,
    search: r.label,
    cells: {
      dimension: r.label,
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
      <h1 className="mb-4 text-lg font-semibold text-text">Top-N Report</h1>
      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), topN, department, jobNo, displayRecord: String(displayRecord) }}
      />
      <SearchableTable
        columns={[
          { key: "dimension", label: dimensionLabel },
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
