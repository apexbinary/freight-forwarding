import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04 O11 "Operations Dashboard Based on Job Status Wise" — cards (not a
// grid): TOTAL JOBS, then one card per Job Status with a count and % of
// total. Confirmed statuses in the reference's own data were CANCELLED
// and OPENED, but Booking.jobStatus is free text, so render whatever
// values actually occur rather than hardcoding a status list.
export default async function DashboardJobStatusWisePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const createdById = param(sp, "createdById");

  const [branches, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(createdById ? { createdById } : {}),
  };

  const jobs = await prisma.booking.findMany({ where, select: { jobStatus: true } });

  const counts = new Map<string, number>();
  for (const j of jobs) {
    const key = j.jobStatus ?? "Not Set";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const total = jobs.length;
  const rows = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "createdById", label: "Created By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  function pct(n: number) {
    return total ? `${((n / total) * 100).toFixed(1)}%` : "0%";
  }

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Operations Dashboard Based on Job Status Wise</h1>
      <p className="mb-4 text-sm text-text-dim">Job counts by Job Status, as a share of the total in range.</p>

      <FilterPanel
        dateLabel="Date Range"
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, createdById }}
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-bg-1 p-4">
          <div className="text-2xl font-semibold text-text">{total.toLocaleString()}</div>
          <div className="text-sm text-text-dim">TOTAL JOBS ({rows.length} statuses)</div>
        </div>
        {rows.map(([status, count]) => (
          <div key={status} className="rounded-lg border border-border bg-bg-1 p-4">
            <div className="text-2xl font-semibold text-text">
              {count.toLocaleString()} <span className="text-sm font-normal text-text-dim">({pct(count)})</span>
            </div>
            <div className="text-sm text-text-dim">{status.toUpperCase()}</div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-text-faint">No jobs match this filter.</p>}
      </div>
    </div>
  );
}
