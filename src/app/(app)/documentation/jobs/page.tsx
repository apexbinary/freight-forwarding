import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function AllJobsPage() {
  const session = await getSession();
  if (!session) return null;

  const jobs = await prisma.booking.findMany({
    where: { companyId: session.companyId, jobNo: { not: null } },
    include: { clientOrg: true, pol: true, pod: true },
    orderBy: { jobDate: "desc" },
  });

  const rows: SearchableRow[] = jobs.map((j) => ({
    key: j.id,
    search: [j.jobNo, j.clientOrg.name, j.pol?.code, j.pod?.code, j.jobStatus, j.operationalStatus]
      .filter(Boolean)
      .join(" "),
    cells: {
      jobNo: (
        <Link href={`/bookings/${j.id}`} className="text-accent hover:underline">
          {j.jobNo}
        </Link>
      ),
      client: j.clientOrg.name,
      pol: <span className="text-text-dim">{j.pol?.code ?? "—"}</span>,
      pod: <span className="text-text-dim">{j.pod?.code ?? "—"}</span>,
      jobStatus: <span className="text-text-dim">{j.jobStatus ?? "—"}</span>,
      operationalStatus: <span className="text-text-dim">{j.operationalStatus ?? "—"}</span>,
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Jobs</h1>
      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "pol", label: "POL" },
          { key: "pod", label: "POD" },
          { key: "jobStatus", label: "Job Status" },
          { key: "operationalStatus", label: "Operational Status" },
        ]}
        rows={rows}
        emptyMessage="No jobs yet."
        searchPlaceholder="Search by job no, client, POL/POD, status…"
      />
    </div>
  );
}
