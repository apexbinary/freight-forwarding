import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DailyCollectionCfsPage() {
  const session = await getSession();
  if (!session) return null;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const activities = await prisma.containerActivity.findMany({
    where: {
      activityDate: { gte: startOfDay, lte: endOfDay },
      terminal: { not: null },
      bookingContainer: { booking: { companyId: session.companyId } },
    },
    include: {
      bookingContainer: { include: { booking: { include: { clientOrg: true } } } },
    },
    orderBy: { terminal: "asc" },
  });

  const byTerminal = new Map<string, typeof activities>();
  for (const a of activities) {
    const key = a.terminal ?? "Unspecified";
    byTerminal.set(key, [...(byTerminal.get(key) ?? []), a]);
  }

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Daily Collection Report - CFS</h1>
      <p className="mb-4 text-sm text-text-dim">
        Today&apos;s container activity at each CFS/terminal ({startOfDay.toLocaleDateString()}).
      </p>

      {byTerminal.size === 0 && <p className="text-text-faint">No activity logged today.</p>}

      {Array.from(byTerminal.entries()).map(([terminal, rows]) => (
        <div key={terminal} className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-text">
            {terminal} <span className="font-normal text-text-faint">({rows.length})</span>
          </h2>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg-1 text-text-dim">
                <tr>
                  <th className="px-3 py-2 font-medium">Job / Shipment No</th>
                  <th className="px-3 py-2 font-medium">Client</th>
                  <th className="px-3 py-2 font-medium">Container No</th>
                  <th className="px-3 py-2 font-medium">Activity</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const c = a.bookingContainer;
                  const b = c.booking;
                  return (
                    <tr key={a.id} className="border-t border-border-soft hover:bg-bg-1">
                      <td className="px-3 py-2">
                        <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
                          {b.jobNo ?? b.shipmentNo ?? b.enquiryNo}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-text">{b.clientOrg.name}</td>
                      <td className="px-3 py-2 text-text-dim">{c.containerNo ?? "—"}</td>
                      <td className="px-3 py-2 text-text-dim">{a.activityType.replaceAll("_", " ")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
