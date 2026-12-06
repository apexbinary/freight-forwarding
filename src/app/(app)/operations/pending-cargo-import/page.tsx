import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

const IMPORT_DEPARTMENTS = ["AIR_IMPORT", "LCL_IMPORT", "SEA_IMPORT_FCL"] as const;

export default async function PendingCargoReportImportPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const podId = param(sp, "podId");

  const [branches, clients, locations] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    department: { in: [...IMPORT_DEPARTMENTS] },
    containers: {
      none: {
        activities: { some: { activityType: { in: ["IMPORT_CARGO_DELIVERY", "IMPORT_CONTAINER_UNLOADING"] } } },
      },
    },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(podId ? { podId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true, pod: true },
    orderBy: { enquiryDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "podId", label: "Destination (POD)", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Pending Cargo Report - Import</h1>
      <p className="mb-4 text-sm text-text-dim">
        Import jobs with no container unloading or cargo delivery logged yet ({bookings.length} total). No date
        range here — this is a backlog of still-pending jobs as of now, not scoped to a single day.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ branchId, clientOrgId, podId }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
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
              branch: <span className="text-text-dim">{b.branch.name}</span>,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              pod: <span className="text-text-dim">{podLabel}</span>,
              eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
            },
          };
        })}
        emptyMessage="No pending import cargo."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
