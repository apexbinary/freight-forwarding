import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AllJobsPage() {
  const session = await getSession();
  if (!session) return null;

  const jobs = await prisma.booking.findMany({
    where: { companyId: session.companyId, jobNo: { not: null } },
    include: { clientOrg: true, pol: true, pod: true },
    orderBy: { jobDate: "desc" },
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Jobs</h1>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Job No</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">POL</th>
              <th className="px-3 py-2 font-medium">POD</th>
              <th className="px-3 py-2 font-medium">Job Status</th>
              <th className="px-3 py-2 font-medium">Operational Status</th>
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-text-faint">
                  No jobs yet.
                </td>
              </tr>
            )}
            {jobs.map((j) => (
              <tr key={j.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/bookings/${j.id}`} className="text-accent hover:underline">
                    {j.jobNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text">{j.clientOrg.name}</td>
                <td className="px-3 py-2 text-text-dim">{j.pol?.code ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{j.pod?.code ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{j.jobStatus ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{j.operationalStatus ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
