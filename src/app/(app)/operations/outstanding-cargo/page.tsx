import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function OutstandingCargoSummaryPage() {
  const session = await getSession();
  if (!session) return null;

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobNo: { not: null },
      // notIn on a nullable enum column would also exclude NULL rows in SQL
      // (NULL NOT IN (...) is UNKNOWN) — an unset status is outstanding too,
      // so include it explicitly rather than silently dropping it.
      OR: [{ operationalStatus: null }, { operationalStatus: { notIn: ["DELIVERED", "CLOSED"] } }],
    },
    include: { clientOrg: true },
    orderBy: { department: "asc" },
  });

  const byDept = new Map<string, typeof bookings>();
  for (const b of bookings) {
    byDept.set(b.department, [...(byDept.get(b.department) ?? []), b]);
  }

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Outstanding Cargo Summary Report</h1>
      <p className="mb-4 text-sm text-text-dim">
        Jobs not yet Delivered or Closed, grouped by department ({bookings.length} total).
      </p>

      {Array.from(byDept.entries()).map(([dept, rows]) => (
        <div key={dept} className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-text">
            {dept.replaceAll("_", " ")} <span className="font-normal text-text-faint">({rows.length})</span>
          </h2>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg-1 text-text-dim">
                <tr>
                  <th className="px-3 py-2 font-medium">Job No</th>
                  <th className="px-3 py-2 font-medium">Client</th>
                  <th className="px-3 py-2 font-medium">Operational Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} className="border-t border-border-soft hover:bg-bg-1">
                    <td className="px-3 py-2">
                      <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                        {b.jobNo}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-text">{b.clientOrg.name}</td>
                    <td className="px-3 py-2 text-text-dim">
                      {b.operationalStatus?.replaceAll("_", " ") ?? "Unset"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {bookings.length === 0 && <p className="text-text-faint">No outstanding cargo.</p>}
    </div>
  );
}
