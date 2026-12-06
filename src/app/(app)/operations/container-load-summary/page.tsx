import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function ContainerLoadPlanSummaryPage() {
  const session = await getSession();
  if (!session) return null;

  const activities = await prisma.containerActivity.findMany({
    where: {
      activityType: "EXPORT_CONTAINER_LOADING",
      bookingContainer: { booking: { companyId: session.companyId } },
    },
    include: {
      bookingContainer: {
        include: { containerType: true, booking: { include: { vessel: true, voyage: true } } },
      },
    },
  });

  const groups = new Map<string, { label: string; containers: number; teu: number }>();
  for (const a of activities) {
    const b = a.bookingContainer.booking;
    const key = b.vesselId && b.voyageId ? `${b.vesselId}-${b.voyageId}` : "unassigned";
    const label = b.vessel && b.voyage ? `${b.vessel.name} / ${b.voyage.voyageNo}` : "No vessel/voyage assigned";
    const teu = Number(a.bookingContainer.containerType?.teu ?? 0);
    const existing = groups.get(key) ?? { label, containers: 0, teu: 0 };
    existing.containers += 1;
    existing.teu += teu;
    groups.set(key, existing);
  }

  const rows = Array.from(groups.values()).sort((a, b) => b.containers - a.containers);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Load Plan Summary</h1>
      <p className="mb-4 text-sm text-text-dim">Loaded containers rolled up by vessel/voyage.</p>

      <SearchableTable
        columns={[
          { key: "label", label: "Vessel / Voyage" },
          { key: "containers", label: "Containers" },
          { key: "teu", label: "TEU" },
        ]}
        rows={rows.map((r): SearchableRow => ({
          key: r.label,
          search: r.label,
          cells: {
            label: r.label,
            containers: <span className="text-text-dim">{r.containers}</span>,
            teu: <span className="text-text-dim">{r.teu.toFixed(2)}</span>,
          },
        }))}
        emptyMessage="No container loading activity logged yet."
        searchPlaceholder="Search by vessel/voyage…"
      />
    </div>
  );
}
