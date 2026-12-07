import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAgingByOrganization } from "@/lib/accounts/outstanding";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const TABS = [
  { key: "ar-ageing", label: "A/R Receivables Ageing Report" },
  { key: "gp-statistics", label: "GP Statistics" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function money(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

// 04's Sales Dashboard has 6 report buttons; only A/R Receivables Ageing
// Report and GP Statistics (Pie-Chart) have confirmed columns (the other
// 4 - Closed Job Report, Job Summary Report, Open Enquiry Report, Open
// Leads - stayed on a loading spinner with no rows in the reference
// pass). GP Statistics appears under this same name/shape in Management
// Dashboard Reports (04 M6), already built this session with confirmed
// Department/P GP/Total GP columns - reused here rather than guessing a
// second shape for the same dialog.
export default async function SalesDashboardPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const tab = (TABS.some((t) => t.key === param(sp, "tab")) ? param(sp, "tab") : "ar-ageing") as TabKey;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const salesPersonId = param(sp, "salesPersonId");
  const clientOrgId = param(sp, "clientOrgId");

  const [branches, users, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  const tabQuery = new URLSearchParams();
  tabQuery.set("datePreset", preset);
  if (param(sp, "from")) tabQuery.set("from", param(sp, "from")!);
  if (param(sp, "to")) tabQuery.set("to", param(sp, "to")!);
  if (branchId) tabQuery.set("branchId", branchId);
  if (salesPersonId) tabQuery.set("salesPersonId", salesPersonId);
  if (clientOrgId) tabQuery.set("clientOrgId", clientOrgId);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Sales Dashboard</h1>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, salesPersonId, clientOrgId }}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`?tab=${t.key}&${tabQuery.toString()}`}
            className={`rounded-md px-3 py-1.5 text-sm ${
              t.key === tab ? "bg-accent text-white" : "border border-border text-text-dim hover:bg-bg-1"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "ar-ageing" ? (
        <ArAgeingTab companyId={session.companyId} clientOrgId={clientOrgId} salesPersonId={salesPersonId} branchId={branchId} />
      ) : (
        <GpStatisticsTab companyId={session.companyId} branchId={branchId} salesPersonId={salesPersonId} clientOrgId={clientOrgId} from={from} to={to} />
      )}
    </div>
  );
}

async function ArAgeingTab({
  companyId,
  clientOrgId,
  salesPersonId,
  branchId,
}: {
  companyId: string;
  clientOrgId: string | undefined;
  salesPersonId: string | undefined;
  branchId: string | undefined;
}) {
  const agingByOrg = await getAgingByOrganization(companyId, "SALES_INVOICE");
  let entries = Array.from(agingByOrg.entries());
  if (clientOrgId) entries = entries.filter(([orgId]) => orgId === clientOrgId);

  const recentBookingByOrg = new Map<string, { salesPerson: string; branch: string }>();
  if (entries.length > 0) {
    const recentBookings = await prisma.booking.findMany({
      where: { companyId, clientOrgId: { in: entries.map(([orgId]) => orgId) } },
      include: { salesPerson: true, branch: true },
      orderBy: { enquiryDate: "desc" },
    });
    for (const b of recentBookings) {
      if (!recentBookingByOrg.has(b.clientOrgId)) {
        recentBookingByOrg.set(b.clientOrgId, { salesPerson: b.salesPerson?.displayName ?? "—", branch: b.branch.name });
      }
    }
  }

  if (salesPersonId || branchId) {
    const matchingOrgIds = new Set(
      (
        await prisma.booking.findMany({
          where: { companyId, ...(salesPersonId ? { salesPersonId } : {}), ...(branchId ? { branchId } : {}) },
          select: { clientOrgId: true },
        })
      ).map((b) => b.clientOrgId)
    );
    entries = entries.filter(([orgId]) => matchingOrgIds.has(orgId));
  }

  return (
    <SearchableTable
      columns={[
        { key: "org", label: "Organization" },
        { key: "salesperson", label: "Salesperson" },
        { key: "controlledBranch", label: "Controlled Branch" },
        { key: "b0to30", label: "0 To 30", align: "right" },
        { key: "b31to60", label: "31 To 60", align: "right" },
        { key: "b61to90", label: "61 To 90", align: "right" },
        { key: "b91to120", label: "91 To 120", align: "right" },
        { key: "b121to150", label: "121 To 150", align: "right" },
        { key: "b151above", label: "151 Above", align: "right" },
        { key: "os", label: "O/S Amount", align: "right" },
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
          },
        };
      })}
      emptyMessage="No outstanding receivables match this filter."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function GpStatisticsTab({
  companyId,
  branchId,
  salesPersonId,
  clientOrgId,
  from,
  to,
}: {
  companyId: string;
  branchId: string | undefined;
  salesPersonId: string | undefined;
  clientOrgId: string | undefined;
  from: Date;
  to: Date;
}) {
  const where: Prisma.BookingWhereInput = {
    companyId,
    enquiryDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
  };
  const bookings = await prisma.booking.findMany({ where, select: { department: true, charges: true } });

  const byDept = new Map<Department, number>();
  for (const b of bookings) {
    const gp = sum(b.charges.map((c) => Number(c.qty) * (Number(c.saleRate) - Number(c.costRate))));
    byDept.set(b.department, (byDept.get(b.department) ?? 0) + gp);
  }
  const rows = Array.from(byDept.entries()).map(([department, gp]) => ({ department, gp }));
  const totalGp = sum(rows.map((r) => r.gp));
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.gp)));

  return (
    <div>
      <SearchableTable
        columns={[
          { key: "department", label: "Department" },
          { key: "pgp", label: "P GP (INR)", align: "right" },
        ]}
        rows={rows.map(
          (r): SearchableRow => ({
            key: r.department,
            search: r.department,
            cells: {
              department: r.department.replaceAll("_", " "),
              pgp: <span className="text-text-dim">{money(r.gp)}</span>,
            },
          })
        )}
        emptyMessage="No charges yet."
        footer={
          <tfoot>
            <tr className="border-t border-border font-medium text-text">
              <td className="px-3 py-2">Total GP</td>
              <td className="px-3 py-2 text-right">{money(totalGp)}</td>
            </tr>
          </tfoot>
        }
      />
      {rows.length > 0 && (
        <div className="mt-6 max-w-xl space-y-2">
          <div className="mb-2 text-xs font-semibold uppercase text-text-faint">GP by Department</div>
          {rows.map((r) => {
            const pct = Math.min(100, (Math.abs(r.gp) / maxAbs) * 100);
            return (
              <div key={r.department} className="flex items-center gap-3">
                <div className="w-40 shrink-0 truncate text-sm text-text-dim">{r.department.replaceAll("_", " ")}</div>
                <div className="flex-1 rounded-sm bg-bg-2">
                  <div className="h-2.5 rounded-sm bg-accent" style={{ width: `${pct}%` }} />
                </div>
                <div className="w-28 shrink-0 text-right text-sm text-text">{money(r.gp)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
