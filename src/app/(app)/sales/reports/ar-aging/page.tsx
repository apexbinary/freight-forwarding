import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAgingByOrganization } from "@/lib/accounts/outstanding";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";

function money(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 04 Reports-Sales "A/R Aging (Clientwise)": per-organization receivables
// ageing. Note on the reference screen: "Report is based on the
// salesperson entered in the job/shipments, not the organization
// master" - Salesperson here is derived from the client's most recent
// booking, same as the Accounts/Management AR reports built earlier
// this session, not a stored field on Organization.
export default async function ArAgeingClientwisePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const controllingBranchId = param(sp, "controllingBranchId");
  const coaId = param(sp, "coaId");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");

  const [branches, accounts, clients, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.chartOfAccount.findMany({ where: { companyId: session.companyId }, orderBy: { code: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const agingByOrg = await getAgingByOrganization(session.companyId, "SALES_INVOICE", new Date(), {
    coaId: coaId || undefined,
    branchId: branchId || undefined,
    controllingBranchId: controllingBranchId || undefined,
    orgId: clientOrgId || undefined,
    salesPersonId: salesPersonId || undefined,
  });
  const entries = Array.from(agingByOrg.entries());

  const recentBookingByOrg = new Map<string, { salesPerson: string; branch: string }>();
  if (entries.length > 0) {
    const recentBookings = await prisma.booking.findMany({
      where: { companyId: session.companyId, clientOrgId: { in: entries.map(([orgId]) => orgId) } },
      include: { salesPerson: true, branch: true },
      orderBy: { enquiryDate: "desc" },
    });
    for (const b of recentBookings) {
      if (!recentBookingByOrg.has(b.clientOrgId)) {
        recentBookingByOrg.set(b.clientOrgId, { salesPerson: b.salesPerson?.displayName ?? "—", branch: b.branch.name });
      }
    }
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "coaId", label: "COA", options: accounts.map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` })) },
    { type: "select", name: "clientOrgId", label: "Organization", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "controllingBranchId", label: "Controlling Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">A/R Aging (Clientwise)</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ branchId, coaId, clientOrgId, controllingBranchId, salesPersonId }} />

      <SearchableTable
        columns={[
          { key: "org", label: "Organization" },
          { key: "salesperson", label: "Salesperson" },
          { key: "controlledBranch", label: "Controlled branch" },
          { key: "b0to30", label: "0 to 30", align: "right" },
          { key: "b31to60", label: "31 to 60", align: "right" },
          { key: "b61to90", label: "61 to 90", align: "right" },
          { key: "b91to120", label: "91 to 120", align: "right" },
          { key: "b121to150", label: "121 to 150", align: "right" },
          { key: "b151above", label: "151 above", align: "right" },
          { key: "os", label: "O/S Amount (INR)", align: "right" },
          { key: "creditDays", label: "Credit Days", align: "right" },
          { key: "creditAmount", label: "Credit Amount", align: "right" },
        ]}
        rows={entries.map(([orgId, { org, buckets }]): SearchableRow => {
          const recent = recentBookingByOrg.get(orgId);
          return {
            key: orgId,
            search: org.name,
            cells: {
              org: org.name,
              salesperson: <span className="text-text-dim">{recent?.salesPerson ?? "—"}</span>,
              controlledBranch: <span className="text-text-dim">{recent?.branch ?? "—"}</span>,
              b0to30: <span className="text-text-dim">{money(buckets.os0to30)}</span>,
              b31to60: <span className="text-text-dim">{money(buckets.os31to60)}</span>,
              b61to90: <span className="text-text-dim">{money(buckets.os61to90)}</span>,
              b91to120: <span className="text-text-dim">{money(buckets.os91to120)}</span>,
              b121to150: <span className="text-text-dim">{money(buckets.os121to150)}</span>,
              b151above: <span className="text-text-dim">{money(buckets.os151above)}</span>,
              os: <span className="text-text-dim">{money(buckets.osTotal)}</span>,
              creditDays: <span className="text-text-dim">{org.creditDays ?? "—"}</span>,
              creditAmount: <span className="text-text-dim">{org.creditLimit ? money(Number(org.creditLimit)) : "—"}</span>,
            },
          };
        })}
        emptyMessage="No outstanding receivables match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
