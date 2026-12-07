import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const DEPARTMENT_OPTIONS = [
  "AIR_EXPORT",
  "AIR_IMPORT",
  "LCL_EXPORT",
  "LCL_IMPORT",
  "SEA_EXPORT_FCL",
  "SEA_IMPORT_FCL",
  "TRANSPORTATION",
].map((d) => ({ value: d, label: d.replaceAll("_", " ") }));

// 04 O10 "Operation Dashboard": only the default "Open Job Status" grid
// is built here — the other four report buttons (Pending Claims, Invoice
// Status Report, Closed Job Report, Job Summary Report) were never
// clicked in the reference pass, so their columns aren't confirmed.
// The "Controlling Branch" and "Account" filters are also skipped: 04
// doesn't confirm what distinct schema concept Controlling Branch maps
// to (Booking has one branchId, already covered by Created Branch), and
// Account's linkage (which GL account?) isn't confirmed either.
export default async function OperationDashboardPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const branchId = param(sp, "branchId");
  const department = param(sp, "department");
  const clientOrgId = param(sp, "clientOrgId");
  const jobStatus = param(sp, "jobStatus");
  const voucherNo = param(sp, "voucherNo");
  const jobNo = param(sp, "jobNo");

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
    ...(from || to
      ? {
          jobDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
          },
        }
      : {}),
    ...(branchId ? { branchId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobStatus ? { jobStatus: { contains: jobStatus, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(voucherNo ? { vouchers: { some: { voucherNo: { contains: voucherNo, mode: "insensitive" } } } } : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: { clientOrg: true },
    orderBy: { jobDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "department", label: "Department", options: DEPARTMENT_OPTIONS },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobStatus", label: "Job Status" },
    { type: "text", name: "voucherNo", label: "Voucher No" },
    { type: "text", name: "jobNo", label: "Job No" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Operation Dashboard - Open Job Status</h1>
      <p className="mb-4 text-sm text-text-dim">KPI status for open jobs.</p>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ from, to, branchId, department, clientOrgId, jobStatus, voucherNo, jobNo }}
      />

      <SearchableTable
        columns={[
          { key: "client", label: "Client Name" },
          { key: "jobNo", label: "Job Number" },
          { key: "jobCreatedDate", label: "Job Created Date" },
          { key: "jobDate", label: "Job Date" },
          { key: "kpiUpdateDate", label: "Latest KPI Update Date" },
          { key: "kpiStatus", label: "Latest KPI Status" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={jobs.map((j): SearchableRow => ({
          key: j.id,
          search: [j.clientOrg.name, j.jobNo, j.jobStatus, j.latestKpiStatus].filter(Boolean).join(" "),
          cells: {
            client: j.clientOrg.name,
            jobNo: (
              <Link href={`/bookings/${j.id}`} className="text-accent hover:underline">
                {j.jobNo}
              </Link>
            ),
            jobCreatedDate: <span className="text-text-dim">{j.createdAt.toLocaleDateString()}</span>,
            jobDate: <span className="text-text-dim">{j.jobDate ? j.jobDate.toLocaleDateString() : "—"}</span>,
            kpiUpdateDate: <span className="text-text-dim">{j.latestKpiUpdateDate ? j.latestKpiUpdateDate.toLocaleDateString() : "—"}</span>,
            kpiStatus: <span className="text-text-dim">{j.latestKpiStatus ?? "—"}</span>,
            remarks: <span className="text-text-dim">{j.remarks ?? "—"}</span>,
          },
        }))}
        emptyMessage="No open jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
