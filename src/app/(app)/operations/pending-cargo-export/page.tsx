import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const EXPORT_DEPARTMENTS = ["AIR_EXPORT", "LCL_EXPORT", "SEA_EXPORT_FCL"] as const;

export default async function PendingCargoReportExportPage() {
  const session = await getSession();
  if (!session) return null;

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobNo: { not: null },
      department: { in: [...EXPORT_DEPARTMENTS] },
      containers: {
        none: { activities: { some: { activityType: { in: ["EXPORT_CARGO_RECEIPT", "EXPORT_CONTAINER_LOADING"] } } } },
      },
    },
    include: { clientOrg: true, pol: true },
    orderBy: { enquiryDate: "desc" },
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Pending Cargo Report - Export</h1>
      <p className="mb-4 text-sm text-text-dim">
        Export jobs with no cargo receipt or container loading logged yet ({bookings.length} total).
      </p>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Job No</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Department</th>
              <th className="px-3 py-2 font-medium">POL</th>
              <th className="px-3 py-2 font-medium">ETD</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-text-faint">
                  No pending export cargo.
                </td>
              </tr>
            )}
            {bookings.map((b) => (
              <tr key={b.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.jobNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text">{b.clientOrg.name}</td>
                <td className="px-3 py-2 text-text-dim">{b.department.replaceAll("_", " ")}</td>
                <td className="px-3 py-2 text-text-dim">{b.pol ? `${b.pol.code} — ${b.pol.name}` : "—"}</td>
                <td className="px-3 py-2 text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
