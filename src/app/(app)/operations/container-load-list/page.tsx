import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ContainerLoadListPage() {
  const session = await getSession();
  if (!session) return null;

  const activities = await prisma.containerActivity.findMany({
    where: {
      activityType: "EXPORT_CONTAINER_LOADING",
      bookingContainer: { booking: { companyId: session.companyId } },
    },
    include: {
      bookingContainer: {
        include: {
          containerType: true,
          booking: { include: { clientOrg: true, vessel: true, voyage: true } },
        },
      },
    },
    orderBy: { activityDate: "desc" },
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Load List</h1>
      <p className="mb-4 text-sm text-text-dim">Containers loaded onto a vessel, most recent first.</p>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Job / Shipment No</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Container No</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Vessel / Voyage</th>
              <th className="px-3 py-2 font-medium">Terminal</th>
              <th className="px-3 py-2 font-medium">Loaded Date</th>
            </tr>
          </thead>
          <tbody>
            {activities.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-text-faint">
                  No container loading activity logged yet.
                </td>
              </tr>
            )}
            {activities.map((a) => {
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
                  <td className="px-3 py-2 text-text-dim">{c.containerType?.isoCode ?? "—"}</td>
                  <td className="px-3 py-2 text-text-dim">
                    {b.vessel ? b.vessel.name : "—"} {b.voyage ? `/ ${b.voyage.voyageNo}` : ""}
                  </td>
                  <td className="px-3 py-2 text-text-dim">{a.terminal ?? "—"}</td>
                  <td className="px-3 py-2 text-text-dim">{a.activityDate.toLocaleDateString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
