import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D21 "Container Transaction and Storage"
// (page 945) — result columns were never confirmed live (empty result, no
// headers shown on the reference tenant). Built on top of the existing
// ContainerActivity log (already used by Operations' Container Operations
// screen) since that's this clone's closest existing concept to a
// container "transaction" — each activity row here is one transaction.
export default async function ContainerTransactionStoragePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const jobNo = param(sp, "jobNo");
  const containerNo = param(sp, "containerNo");

  const where: Prisma.ContainerActivityWhereInput = {
    activityDate: { gte: from, lte: to },
    bookingContainer: {
      booking: { companyId: session.companyId, ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}) },
      ...(containerNo ? { containerNo: { contains: containerNo, mode: "insensitive" } } : {}),
    },
  };

  const activities = await prisma.containerActivity.findMany({
    where,
    include: { bookingContainer: { include: { booking: true } } },
    orderBy: { activityDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "containerNo", label: "Container No." },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Transaction and Storage</h1>
      <p className="mb-4 text-sm text-text-dim">Container-level transaction and storage detail.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), jobNo, containerNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No." },
          { key: "containerNo", label: "Container No." },
          { key: "transaction", label: "Transaction" },
          { key: "date", label: "Date" },
          { key: "terminal", label: "Terminal / CFS" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={activities.map((a): SearchableRow => ({
          key: a.id,
          search: [a.bookingContainer.booking.jobNo, a.bookingContainer.containerNo].filter(Boolean).join(" "),
          cells: {
            jobNo: (
              <Link href={`/bookings/${a.bookingContainer.booking.id}`} className="text-accent hover:underline">
                {a.bookingContainer.booking.jobNo ?? "—"}
              </Link>
            ),
            containerNo: <span className="text-text-dim">{a.bookingContainer.containerNo ?? "—"}</span>,
            transaction: <span className="text-text-dim">{a.activityType.replaceAll("_", " ")}</span>,
            date: <span className="text-text-dim">{a.activityDate.toLocaleDateString()}</span>,
            terminal: <span className="text-text-dim">{a.terminal ?? "—"}</span>,
            remarks: <span className="text-text-dim">{a.remarks ?? "—"}</span>,
          },
        }))}
        emptyMessage="No container transactions match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
