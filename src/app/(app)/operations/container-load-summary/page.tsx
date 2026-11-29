import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Vessel / Voyage</th>
              <th className="px-3 py-2 font-medium">Containers</th>
              <th className="px-3 py-2 font-medium">TEU</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-text-faint">
                  No container loading activity logged yet.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">{r.label}</td>
                <td className="px-3 py-2 text-text-dim">{r.containers}</td>
                <td className="px-3 py-2 text-text-dim">{r.teu.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
