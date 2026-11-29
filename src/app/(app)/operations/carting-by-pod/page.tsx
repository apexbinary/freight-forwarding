import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">POD</th>
              <th className="px-3 py-2 font-medium">Carting Activities</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={2} className="px-3 py-6 text-center text-text-faint">
                  No carting activity logged yet.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.podLabel} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">{r.podLabel}</td>
                <td className="px-3 py-2 text-text-dim">{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
