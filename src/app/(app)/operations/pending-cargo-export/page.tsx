import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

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

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "pol", label: "POL" },
          { key: "etd", label: "ETD" },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const polLabel = b.pol ? `${b.pol.code} — ${b.pol.name}` : "—";
          return {
            key: b.id,
            search: [b.jobNo, b.clientOrg.name, b.department, polLabel].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.jobNo}
                </Link>
              ),
              client: b.clientOrg.name,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              pol: <span className="text-text-dim">{polLabel}</span>,
              etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
            },
          };
        })}
        emptyMessage="No pending export cargo."
        searchPlaceholder="Search by job no, client, department, POL…"
      />
    </div>
  );
}
