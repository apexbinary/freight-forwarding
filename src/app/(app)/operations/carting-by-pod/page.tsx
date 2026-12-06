import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function CartingByPodPage() {
  const session = await getSession();
  if (!session) return null;

  const activities = await prisma.containerActivity.findMany({
    where: { activityType: "CARTING", bookingContainer: { booking: { companyId: session.companyId } } },
    include: { bookingContainer: { include: { booking: { include: { pod: true } } } } },
  });

  const groups = new Map<string, { podLabel: string; count: number }>();
  for (const a of activities) {
    const pod = a.bookingContainer.booking.pod;
    const key = pod ? pod.id : "unknown";
    const podLabel = pod ? `${pod.code} — ${pod.name}` : "Unspecified POD";
    const existing = groups.get(key) ?? { podLabel, count: 0 };
    existing.count += 1;
    groups.set(key, existing);
  }

  const rows = Array.from(groups.values()).sort((a, b) => b.count - a.count);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Sector/POD Wise Carting Report</h1>
      <p className="mb-4 text-sm text-text-dim">Carting activity counts grouped by Port of Discharge.</p>

      <SearchableTable
        columns={[
          { key: "pod", label: "POD" },
          { key: "count", label: "Carting Activities" },
        ]}
        rows={rows.map((r): SearchableRow => ({
          key: r.podLabel,
          search: r.podLabel,
          cells: { pod: r.podLabel, count: <span className="text-text-dim">{r.count}</span> },
        }))}
        emptyMessage="No carting activity logged yet."
        searchPlaceholder="Search by POD…"
      />
    </div>
  );
}
