import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_CLOSE_DATE", label: "Job Close Date" },
  { value: "JOB_DATE", label: "Job Date" },
];

// 04-reference-field-inventory.md R-D12 "Loss Profit Job List" (page 1325)
// — result columns weren't confirmed live (empty result on the reference
// tenant). The menu text says it lists jobs where cost is booked but sale
// is not, so that's the filter condition built here; columns follow the
// same shape as this app's other job-profitability lists (Job No/Client/
// Department/Sales Person/P.Sale/P.Cost/GP) since no other column set was
// ever observed to confirm or contradict.
export default async function LossProfitJobListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_CLOSE_DATE";
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const clientOrgId = param(sp, "clientOrgId");
  const jobStatus = param(sp, "jobStatus");
  const salesPersonId = param(sp, "salesPersonId");
  const branchId = param(sp, "branchId");
  const jobNo = param(sp, "jobNo");

  const dateColumn = dateField === "JOB_DATE" ? "jobDate" : "jobClosedDate";

  const [orgs, users, branches] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    [dateColumn]: { gte: from, lte: to },
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobStatus ? { jobStatus: { contains: jobStatus, mode: "insensitive" } } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(branchId ? { branchId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true, salesPerson: true, charges: true },
    orderBy: { jobDate: "desc" },
  });

  const lossJobs = bookings.filter((b) => {
    const hasCost = b.charges.some((c) => Number(c.costRate) > 0);
    const hasSale = b.charges.some((c) => Number(c.saleRate) > 0);
    return hasCost && !hasSale;
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "select", name: "clientOrgId", label: "Organization", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
    { type: "text", name: "jobStatus", label: "Job Status" },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "text", name: "jobNo", label: "Job No." },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Loss Profit Job List</h1>
      <p className="mb-4 text-sm text-text-dim">Jobs where cost is booked but sale is not.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, clientOrgId, jobStatus, salesPersonId, branchId, jobNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "branch", label: "Branch" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "jobDate", label: "Job Date" },
          { key: "jobClosedDate", label: "Job Close Date" },
          { key: "sale", label: "P.Sale", align: "right" },
          { key: "cost", label: "P.Cost", align: "right" },
          { key: "gp", label: "GP", align: "right" },
          { key: "jobStatus", label: "Job Status" },
        ]}
        rows={lossJobs.map((b): SearchableRow => {
          const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
          const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
          return {
            key: b.id,
            search: [b.jobNo, b.clientOrg.name].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo}</Link>
              ),
              client: b.clientOrg.name,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              branch: <span className="text-text-dim">{b.branch.name}</span>,
              salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
              jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              jobClosedDate: <span className="text-text-dim">{b.jobClosedDate ? b.jobClosedDate.toLocaleDateString() : "—"}</span>,
              sale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
              cost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
              gp: <span className={sale - cost < 0 ? "text-danger" : "text-text-dim"}>{(sale - cost).toFixed(2)}</span>,
              jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No loss-profit jobs match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
