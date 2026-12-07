import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAgingByOrganization } from "@/lib/accounts/outstanding";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const TABS = [
  { key: "shipment-details", label: "Shipment Details" },
  { key: "accounts-receivables", label: "Accounts Receivables" },
  { key: "accounts-payables", label: "Accounts Payables" },
  { key: "bank-cash-balance", label: "Bank / Cash Balance" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function money(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

// 04 M7 "Weekly and Monthly Reports": of its 7 tabs (Show All, Job
// Details, Shipment Details, Salesperson Call Sheet, Accounts
// Receivables, Accounts Payables, Bank / Cash Balance), Job Details and
// Salesperson Call Sheet returned heading-only/no rows, so only the
// other 4 are built. The "Type" filter is skipped - 04 confirms it's a
// dropdown but never recorded its option values.
export default async function WeeklyMonthlyReportsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const tab = (TABS.some((t) => t.key === param(sp, "tab")) ? param(sp, "tab") : "shipment-details") as TabKey;
  const branchId = param(sp, "branchId");
  const fromParam = param(sp, "from");
  const toParam = param(sp, "to");

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const from = fromParam ? new Date(fromParam) : defaultFrom;
  const to = toParam ? new Date(`${toParam}T23:59:59.999`) : now;

  const branches = await prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
  ];

  const tabQuery = new URLSearchParams();
  if (branchId) tabQuery.set("branchId", branchId);
  if (fromParam) tabQuery.set("from", fromParam);
  if (toParam) tabQuery.set("to", toParam);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Weekly and Monthly Reports</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from: fromParam, to: toParam, branchId }} />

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

      {tab === "shipment-details" && <ShipmentDetailsTab companyId={session.companyId} branchId={branchId} from={from} to={to} />}
      {tab === "accounts-receivables" && <AccountsReceivablesTab companyId={session.companyId} />}
      {tab === "accounts-payables" && <AccountsPayablesTab companyId={session.companyId} />}
      {tab === "bank-cash-balance" && <BankCashBalanceTab companyId={session.companyId} />}
    </div>
  );
}

async function ShipmentDetailsTab({
  companyId,
  branchId,
  from,
  to,
}: {
  companyId: string;
  branchId: string | undefined;
  from: Date;
  to: Date;
}) {
  const where: Prisma.BookingWhereInput = {
    companyId,
    shipmentNo: { not: null },
    shipmentDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { branch: true, containers: { include: { containerType: true } }, charges: true },
  });

  type Group = {
    branch: string;
    department: Department;
    shipments: number;
    income: number;
    expense: number;
    gWeight: number;
    volume: number;
    teu: number;
    containers: number;
  };
  const groups = new Map<string, Group>();
  for (const b of bookings) {
    const key = `${b.branchId}:${b.department}`;
    const g = groups.get(key) ?? {
      branch: b.branch.name,
      department: b.department,
      shipments: 0,
      income: 0,
      expense: 0,
      gWeight: 0,
      volume: 0,
      teu: 0,
      containers: 0,
    };
    g.shipments += 1;
    g.income += sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
    g.expense += sum(b.charges.map((c) => Number(c.qty) * Number(c.costRate)));
    g.gWeight += sum(b.containers.map((c) => c.grossWeight));
    g.volume += sum(b.containers.map((c) => c.volume));
    g.teu += sum(b.containers.map((c) => c.containerType?.teu));
    g.containers += b.containers.length;
    groups.set(key, g);
  }

  const rows = Array.from(groups.values());
  const totals = rows.reduce(
    (acc, r) => ({
      shipments: acc.shipments + r.shipments,
      income: acc.income + r.income,
      expense: acc.expense + r.expense,
      gWeight: acc.gWeight + r.gWeight,
      volume: acc.volume + r.volume,
      teu: acc.teu + r.teu,
      containers: acc.containers + r.containers,
    }),
    { shipments: 0, income: 0, expense: 0, gWeight: 0, volume: 0, teu: 0, containers: 0 }
  );

  return (
    <SearchableTable
      columns={[
        { key: "branch", label: "Branch" },
        { key: "department", label: "Department" },
        { key: "noOfShipments", label: "No of Shipments", align: "right" },
        { key: "pIncome", label: "P Income", align: "right" },
        { key: "pExpense", label: "P Expense", align: "right" },
        { key: "provisionalGp", label: "Provisional GP", align: "right" },
        { key: "aIncome", label: "A Income", align: "right" },
        { key: "aExpense", label: "A Expense", align: "right" },
        { key: "actualGp", label: "Actual GP", align: "right" },
        { key: "gWeight", label: "G.Weight", align: "right" },
        { key: "vWeight", label: "V.Weight", align: "right" },
        { key: "volume", label: "Volume", align: "right" },
        { key: "noOfTeu", label: "No of TEU", align: "right" },
        { key: "noOfContainer", label: "No of Container", align: "right" },
      ]}
      rows={rows.map((r): SearchableRow => {
        const gp = r.income - r.expense;
        return {
          key: `${r.branch}:${r.department}`,
          search: [r.branch, r.department].join(" "),
          cells: {
            branch: r.branch,
            department: <span className="text-text-dim">{r.department.replaceAll("_", " ")}</span>,
            noOfShipments: <span className="text-text-dim">{r.shipments}</span>,
            pIncome: <span className="text-text-dim">{money(r.income)}</span>,
            pExpense: <span className="text-text-dim">{money(r.expense)}</span>,
            provisionalGp: <span className="text-text-dim">{money(gp)}</span>,
            aIncome: <span className="text-text-dim">{money(r.income)}</span>,
            aExpense: <span className="text-text-dim">{money(r.expense)}</span>,
            actualGp: <span className="text-text-dim">{money(gp)}</span>,
            gWeight: <span className="text-text-dim">{money(r.gWeight)}</span>,
            // V.Weight (volumetric/chargeable weight) has no confirmed
            // formula anywhere in the reference notes - left blank rather
            // than guessing a conversion factor.
            vWeight: <span className="text-text-dim">—</span>,
            volume: <span className="text-text-dim">{money(r.volume)}</span>,
            noOfTeu: <span className="text-text-dim">{money(r.teu)}</span>,
            noOfContainer: <span className="text-text-dim">{r.containers}</span>,
          },
        };
      })}
      emptyMessage="No shipments match this filter — try widening the date range."
      searchPlaceholder="Refine within these results…"
      footer={
        <tfoot>
          <tr className="border-t border-border font-medium text-text">
            <td className="px-3 py-2" colSpan={2}>
              Total
            </td>
            <td className="px-3 py-2 text-right">{totals.shipments}</td>
            <td className="px-3 py-2 text-right">{money(totals.income)}</td>
            <td className="px-3 py-2 text-right">{money(totals.expense)}</td>
            <td className="px-3 py-2 text-right">{money(totals.income - totals.expense)}</td>
            <td className="px-3 py-2 text-right">{money(totals.income)}</td>
            <td className="px-3 py-2 text-right">{money(totals.expense)}</td>
            <td className="px-3 py-2 text-right">{money(totals.income - totals.expense)}</td>
            <td className="px-3 py-2 text-right">{money(totals.gWeight)}</td>
            <td className="px-3 py-2 text-right">—</td>
            <td className="px-3 py-2 text-right">{money(totals.volume)}</td>
            <td className="px-3 py-2 text-right">{money(totals.teu)}</td>
            <td className="px-3 py-2 text-right">{totals.containers}</td>
          </tr>
        </tfoot>
      }
    />
  );
}

async function AccountsReceivablesTab({ companyId }: { companyId: string }) {
  const agingByOrg = await getAgingByOrganization(companyId, "SALES_INVOICE");
  const entries = Array.from(agingByOrg.entries());

  const salesPersonByOrg = new Map<string, string>();
  if (entries.length > 0) {
    const recentBookings = await prisma.booking.findMany({
      where: { companyId, clientOrgId: { in: entries.map(([orgId]) => orgId) } },
      include: { salesPerson: true },
      orderBy: { enquiryDate: "desc" },
    });
    for (const b of recentBookings) {
      if (!salesPersonByOrg.has(b.clientOrgId) && b.salesPerson) salesPersonByOrg.set(b.clientOrgId, b.salesPerson.displayName);
    }
  }

  return (
    <SearchableTable
      columns={[
        { key: "org", label: "Organization" },
        { key: "salesPerson", label: "Salesperson" },
        { key: "b0to30", label: "0 to 30", align: "right" },
        { key: "b31to60", label: "30 to 60", align: "right" },
        { key: "b61to90", label: "60 to 90", align: "right" },
        { key: "b91to120", label: "90 to 120", align: "right" },
        { key: "b121to150", label: "120 to 150", align: "right" },
        { key: "b151above", label: "Above 150", align: "right" },
        { key: "os", label: "O/S Amount", align: "right" },
      ]}
      rows={entries.map(([orgId, { org, buckets }]): SearchableRow => ({
        key: orgId,
        search: org.name,
        cells: {
          org: org.name,
          salesPerson: <span className="text-text-dim">{salesPersonByOrg.get(orgId) ?? "—"}</span>,
          b0to30: <span className="text-text-dim">{money(buckets.os0to30)}</span>,
          b31to60: <span className="text-text-dim">{money(buckets.os31to60)}</span>,
          b61to90: <span className="text-text-dim">{money(buckets.os61to90)}</span>,
          b91to120: <span className="text-text-dim">{money(buckets.os91to120)}</span>,
          b121to150: <span className="text-text-dim">{money(buckets.os121to150)}</span>,
          b151above: <span className="text-text-dim">{money(buckets.os151above)}</span>,
          os: <span className="text-text-dim">{money(buckets.osTotal)}</span>,
        },
      }))}
      emptyMessage="No outstanding receivables."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function AccountsPayablesTab({ companyId }: { companyId: string }) {
  const agingByOrg = await getAgingByOrganization(companyId, "PURCHASE_INVOICE");
  const entries = Array.from(agingByOrg.entries());

  return (
    <SearchableTable
      columns={[
        { key: "org", label: "Organization" },
        { key: "b0to30", label: "0 to 30", align: "right" },
        { key: "b31to60", label: "30 to 60", align: "right" },
        { key: "b61to90", label: "60 to 90", align: "right" },
        { key: "b91to120", label: "90 to 120", align: "right" },
        { key: "b121to150", label: "120 to 150", align: "right" },
        { key: "b151above", label: "Above 150", align: "right" },
        { key: "os", label: "O/S Amount", align: "right" },
      ]}
      rows={entries.map(([orgId, { org, buckets }]): SearchableRow => ({
        key: orgId,
        search: org.name,
        cells: {
          org: org.name,
          b0to30: <span className="text-text-dim">{money(buckets.os0to30)}</span>,
          b31to60: <span className="text-text-dim">{money(buckets.os31to60)}</span>,
          b61to90: <span className="text-text-dim">{money(buckets.os61to90)}</span>,
          b91to120: <span className="text-text-dim">{money(buckets.os91to120)}</span>,
          b121to150: <span className="text-text-dim">{money(buckets.os121to150)}</span>,
          b151above: <span className="text-text-dim">{money(buckets.os151above)}</span>,
          os: <span className="text-text-dim">{money(buckets.osTotal)}</span>,
        },
      }))}
      emptyMessage="No outstanding payables."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function BankCashBalanceTab({ companyId }: { companyId: string }) {
  // Heuristic: no dedicated "is bank/cash account" flag exists on
  // ChartOfAccount, so this matches ASSET-type accounts whose name
  // mentions bank or cash - documented simplification, not a confirmed
  // mapping.
  const accounts = await prisma.chartOfAccount.findMany({
    where: {
      companyId,
      type: "ASSET",
      OR: [{ name: { contains: "bank", mode: "insensitive" } }, { name: { contains: "cash", mode: "insensitive" } }],
    },
    include: { glEntries: true },
    orderBy: { code: "asc" },
  });

  const rows = accounts.map((a) => ({
    code: a.code,
    name: a.name,
    balance: sum(a.glEntries.map((e) => e.debit)) - sum(a.glEntries.map((e) => e.credit)),
  }));
  const total = sum(rows.map((r) => r.balance));

  return (
    <SearchableTable
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Name" },
        { key: "balance", label: "Balance", align: "right" },
      ]}
      rows={rows.map(
        (r): SearchableRow => ({
          key: r.code,
          search: [r.code, r.name].join(" "),
          cells: {
            code: r.code,
            name: r.name,
            balance: <span className="text-text-dim">{money(r.balance)}</span>,
          },
        })
      )}
      emptyMessage="No bank/cash accounts found."
      searchPlaceholder="Refine within these results…"
      footer={
        <tfoot>
          <tr className="border-t border-border font-medium text-text">
            <td className="px-3 py-2" colSpan={2}>
              Report Total
            </td>
            <td className="px-3 py-2 text-right">{money(total)}</td>
          </tr>
        </tfoot>
      }
    />
  );
}
