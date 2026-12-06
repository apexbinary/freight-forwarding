import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, OperationalStatus, Prisma } from "@/generated/prisma/client";

export default async function OutstandingCargoSummaryPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const department = param(sp, "department");
  const operationalStatus = param(sp, "operationalStatus");

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    // notIn on a nullable enum column would also exclude NULL rows in SQL
    // (NULL NOT IN (...) is UNKNOWN) — an unset status is outstanding too,
    // so include it explicitly rather than silently dropping it.
    ...(operationalStatus
      ? { operationalStatus: operationalStatus as OperationalStatus }
      : { OR: [{ operationalStatus: null }, { operationalStatus: { notIn: ["DELIVERED", "CLOSED"] } }] }),
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(department ? { department: department as Department } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true },
    orderBy: [{ department: "asc" }, { jobNo: "asc" }],
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: [
        "AIR_EXPORT",
        "AIR_IMPORT",
        "LCL_EXPORT",
        "LCL_IMPORT",
        "SEA_EXPORT_FCL",
        "SEA_IMPORT_FCL",
        "TRANSPORTATION",
      ].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    {
      type: "select",
      name: "operationalStatus",
      label: "Operational Status",
      options: [
        "OPENED",
        "VALIDATED",
        "ACTIVITY_COMPLETED",
        "CLOSED",
        "RE_OPENED",
        "EXIT",
        "CUSTOMS",
        "ON_RAIL",
        "DISCHARGED",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "PICK_UP",
        "VAT_INSPECTION",
        "MOFAIC",
      ].map((s) => ({ value: s, label: s.replaceAll("_", " ") })),
    },
  ];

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
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        department: <span className="text-text-dim">{department}</span>,
        status: <span className="text-text-dim">{status}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Outstanding Cargo Summary Report</h1>
      <p className="mb-4 text-sm text-text-dim">
        Jobs not yet Delivered or Closed ({bookings.length} total). No date range here — this is a backlog as of
        now, not scoped to a single day. Setting Operational Status above overrides the default
        not-Delivered/not-Closed filter.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ branchId, clientOrgId, department, operationalStatus }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "department", label: "Department" },
          { key: "status", label: "Operational Status" },
        ]}
        rows={rows}
        emptyMessage="No outstanding cargo."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
