import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function OperationsContainersPage() {
  const session = await getSession();
  if (!session) return null;

  const containers = await prisma.bookingContainer.findMany({
    where: { booking: { companyId: session.companyId } },
    include: {
      booking: { include: { clientOrg: true } },
      containerType: true,
      activities: { orderBy: { activityDate: "desc" }, take: 1 },
    },
    orderBy: { id: "desc" },
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Container Operations</h1>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Job / Shipment No</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Container No</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Pcs</th>
              <th className="px-3 py-2 font-medium">Latest Activity</th>
            </tr>
          </thead>
          <tbody>
            {containers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-text-faint">
                  No containers yet.
                </td>
              </tr>
            )}
            {containers.map((c) => (
              <tr key={c.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
                    {c.booking.jobNo ?? c.booking.shipmentNo ?? c.booking.enquiryNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text">{c.booking.clientOrg.name}</td>
                <td className="px-3 py-2 text-text-dim">{c.containerNo ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{c.containerType?.isoCode ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{c.pcs ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">
                  {c.activities[0] ? `${c.activities[0].activityType.replaceAll("_", " ")} — ${c.activities[0].activityDate.toLocaleDateString()}` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
