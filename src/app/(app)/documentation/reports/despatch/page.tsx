import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D20 "Despatch Report" (page 870) — the
// 3 "Original Sent To" columns (who received each original B/L) aren't
// modeled anywhere in this clone (the existing Despatch Details concept
// from the Invoice voucher tracks a courier for the voucher document, not
// the Bill of Lading) — kept as columns but always "—".
export default async function DespatchReportPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    jobDate: { gte: from, lte: to },
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { carrierOrg: true },
    orderBy: { jobDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Despatch Report</h1>
      <p className="mb-4 text-sm text-text-dim">Original B/L despatch tracking per job.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to") }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "date", label: "Date" },
          { key: "mblNo", label: "MBL No" },
          { key: "blNo", label: "BL No" },
          { key: "carrier", label: "Carrier" },
          { key: "sentTo1", label: "1st Original Sent To" },
          { key: "sentTo2", label: "2nd Original Sent To" },
          { key: "sentTo3", label: "3rd Original Sent To" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.mblNo, b.hblNo].filter(Boolean).join(" "),
          cells: {
            jobNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo}</Link>
            ),
            date: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
            mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
            blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
            carrier: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
            sentTo1: <span className="text-text-dim">—</span>,
            sentTo2: <span className="text-text-dim">—</span>,
            sentTo3: <span className="text-text-dim">—</span>,
          },
        }))}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
