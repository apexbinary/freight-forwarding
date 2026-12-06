import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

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
    orderBy: [{ department: "asc" }, { jobNo: "asc" }],
  });

  const rows: SearchableRow[] = bookings.map((b) => {
    const department = b.department.replaceAll("_", " ");
    const status = b.operationalStatus?.replaceAll("_", " ") ?? "Unset";
    return {
      key: b.id,
      search: [b.jobNo, b.clientOrg.name, department, status].filter(Boolean).join(" "),
      cells: {
        jobNo: (
          <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
            {b.jobNo}
          </Link>
        ),
        client: b.clientOrg.name,
        department: <span className="text-text-dim">{department}</span>,
        status: <span className="text-text-dim">{status}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Outstanding Cargo Summary Report</h1>
      <p className="mb-4 text-sm text-text-dim">
        Jobs not yet Delivered or Closed ({bookings.length} total).
      </p>

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "status", label: "Operational Status" },
        ]}
        rows={rows}
        emptyMessage="No outstanding cargo."
        searchPlaceholder="Search by job no, client, department, status…"
      />
    </div>
  );
}
