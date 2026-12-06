import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

const IMPORT_DEPARTMENTS = ["AIR_IMPORT", "LCL_IMPORT", "SEA_IMPORT_FCL"] as const;

export default async function PendingCargoReportImportPage() {
  const session = await getSession();
  if (!session) return null;

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobNo: { not: null },
      department: { in: [...IMPORT_DEPARTMENTS] },
      containers: {
        none: {
          activities: { some: { activityType: { in: ["IMPORT_CARGO_DELIVERY", "IMPORT_CONTAINER_UNLOADING"] } } },
        },
      },
    },
    include: { clientOrg: true, pod: true },
    orderBy: { enquiryDate: "desc" },
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Pending Cargo Report - Import</h1>
      <p className="mb-4 text-sm text-text-dim">
        Import jobs with no container unloading or cargo delivery logged yet ({bookings.length} total).
      </p>

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "pod", label: "POD" },
          { key: "eta", label: "ETA" },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const podLabel = b.pod ? `${b.pod.code} — ${b.pod.name}` : "—";
          return {
            key: b.id,
            search: [b.jobNo, b.clientOrg.name, b.department, podLabel].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.jobNo}
                </Link>
              ),
              client: b.clientOrg.name,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              pod: <span className="text-text-dim">{podLabel}</span>,
              eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
            },
          };
        })}
        emptyMessage="No pending import cargo."
        searchPlaceholder="Search by job no, client, department, POD…"
      />
    </div>
  );
}
