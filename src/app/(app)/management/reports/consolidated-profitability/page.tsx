import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const TABS = [
  { key: "breakup", label: "Job Vouchers Breakup" },
  { key: "all", label: "Job Vouchers All" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function monthKey(d: Date) {
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
}

function money(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 04 M7 "Consolidated Profitability": of its 6 tabs (Show All,
// Consolidated Profitability, Job Vouchers Breakup, Job Vouchers All,
// Pending Vouchers, Pending Provisions), only Job Vouchers Breakup and
// Job Vouchers All have confirmed columns/rows - the other 4 were
// recorded with no data or not read separately, so only these two are
// built. Both are one row per GL line on job-linked vouchers (Account
// Name/Dr/Cr vary by line within a voucher, same grain as Daily
// Collection-CFS), so they share one query. The Division filter is
// skipped - 04 confirms its 4 option values but Booking has no
// division link, and Division doesn't appear in either tab's own
// confirmed result columns (filter-only, no display need).
export default async function ConsolidatedProfitabilityPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const tab = (TABS.some((t) => t.key === param(sp, "tab")) ? param(sp, "tab") : "breakup") as TabKey;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const department = param(sp, "department");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");

  const [branches, clients, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const bookingFilter: Prisma.BookingWhereInput = {
    jobNo: { not: null },
    ...(branchId ? { branchId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
  };

  const entries = await prisma.gLEntry.findMany({
    where: {
      companyId: session.companyId,
      entryDate: { gte: from, lte: to },
      voucher: { booking: bookingFilter },
    },
    include: {
      account: true,
      voucher: { include: { org: true, booking: { include: { salesPerson: true } } } },
    },
    orderBy: { entryDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  const tabQuery = new URLSearchParams();
  if (branchId) tabQuery.set("branchId", branchId);
  if (department) tabQuery.set("department", department);
  if (clientOrgId) tabQuery.set("clientOrgId", clientOrgId);
  if (salesPersonId) tabQuery.set("salesPersonId", salesPersonId);
  tabQuery.set("datePreset", preset);
  if (param(sp, "from")) tabQuery.set("from", param(sp, "from")!);
  if (param(sp, "to")) tabQuery.set("to", param(sp, "to")!);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Consolidated Profitability</h1>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, department, clientOrgId, salesPersonId }}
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

      {tab === "breakup" ? (
        <SearchableTable
          columns={[
            { key: "coa", label: "COA" },
            { key: "coaType", label: "COA Type" },
            { key: "department", label: "Department" },
            { key: "jobNo", label: "Job No." },
            { key: "shipmentNo", label: "Shipment No." },
            { key: "jobDate", label: "Job Date" },
            { key: "voucherNo", label: "Voucher No." },
            { key: "glDate", label: "GL Date" },
            { key: "narration", label: "Narration" },
            { key: "status", label: "Status" },
            { key: "client", label: "Client" },
            { key: "salesperson", label: "Salesperson" },
            { key: "drAmount", label: "Dr Amount", align: "right" },
            { key: "crAmount", label: "Cr Amount", align: "right" },
            { key: "ledgerAmount", label: "Ledger Amount (INR)", align: "right" },
          ]}
          rows={entries.map((e): SearchableRow => {
            const v = e.voucher;
            const b = v.booking;
            return {
              key: e.id,
              search: [v.voucherNo, e.account.name, b?.jobNo, b?.shipmentNo].filter(Boolean).join(" "),
              cells: {
                coa: e.account.name,
                coaType: <span className="text-text-dim">{e.account.type}</span>,
                department: <span className="text-text-dim">{b?.department.replaceAll("_", " ") ?? "—"}</span>,
                jobNo: <span className="text-text-dim">{b?.jobNo ?? "—"}</span>,
                shipmentNo: <span className="text-text-dim">{b?.shipmentNo ?? "—"}</span>,
                jobDate: <span className="text-text-dim">{b?.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
                voucherNo: (
                  <Link href={`/accounts/vouchers/sales-invoice/${v.id}`} className="text-accent hover:underline">
                    {v.voucherNo}
                  </Link>
                ),
                glDate: <span className="text-text-dim">{v.glDate ? v.glDate.toLocaleDateString() : "—"}</span>,
                narration: <span className="text-text-dim">{v.remarks ?? "—"}</span>,
                status: <span className="text-text-dim">{v.status}</span>,
                client: <span className="text-text-dim">{v.org.name}</span>,
                salesperson: <span className="text-text-dim">{b?.salesPerson?.displayName ?? "—"}</span>,
                drAmount: <span className="text-text-dim">{money(Number(e.debit))}</span>,
                crAmount: <span className="text-text-dim">{money(Number(e.credit))}</span>,
                ledgerAmount: <span className="text-text-dim">{money(Number(e.debit) - Number(e.credit))}</span>,
              },
            };
          })}
          emptyMessage="No job vouchers match this filter — try widening the date range."
          searchPlaceholder="Refine within these results…"
        />
      ) : (
        <SearchableTable
          columns={[
            { key: "coa", label: "COA" },
            { key: "coaType", label: "COA Type" },
            { key: "coaGroup", label: "COA Group" },
            { key: "coaSubgroup", label: "COA Subgroup" },
            { key: "jobNo", label: "Job No." },
            { key: "jobDate", label: "Job Date" },
            { key: "jobMonth", label: "Job Month" },
            { key: "voucherNo", label: "Voucher No." },
            { key: "glDate", label: "GL Date" },
            { key: "glMonth", label: "GL Month" },
            { key: "drAmount", label: "Dr Amount", align: "right" },
            { key: "crAmount", label: "Cr Amount", align: "right" },
            { key: "netAmount", label: "Net Amount", align: "right" },
            { key: "narration", label: "Narration" },
          ]}
          rows={entries.map((e): SearchableRow => {
            const v = e.voucher;
            const b = v.booking;
            return {
              key: e.id,
              search: [v.voucherNo, e.account.name, b?.jobNo].filter(Boolean).join(" "),
              cells: {
                coa: e.account.name,
                coaType: <span className="text-text-dim">{e.account.type}</span>,
                coaGroup: <span className="text-text-dim">{e.account.group ?? "—"}</span>,
                coaSubgroup: <span className="text-text-dim">{e.account.subgroup ?? "—"}</span>,
                jobNo: <span className="text-text-dim">{b?.jobNo ?? "—"}</span>,
                jobDate: <span className="text-text-dim">{b?.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
                jobMonth: <span className="text-text-dim">{b?.jobDate ? monthKey(b.jobDate) : "—"}</span>,
                voucherNo: (
                  <Link href={`/accounts/vouchers/sales-invoice/${v.id}`} className="text-accent hover:underline">
                    {v.voucherNo}
                  </Link>
                ),
                glDate: <span className="text-text-dim">{v.glDate ? v.glDate.toLocaleDateString() : "—"}</span>,
                glMonth: <span className="text-text-dim">{v.glDate ? monthKey(v.glDate) : "—"}</span>,
                drAmount: <span className="text-text-dim">{money(Number(e.debit))}</span>,
                crAmount: <span className="text-text-dim">{money(Number(e.credit))}</span>,
                netAmount: <span className="text-text-dim">{money(Number(e.debit) - Number(e.credit))}</span>,
                narration: <span className="text-text-dim">{v.remarks ?? "—"}</span>,
              },
            };
          })}
          emptyMessage="No job vouchers match this filter — try widening the date range."
          searchPlaceholder="Refine within these results…"
        />
      )}
    </div>
  );
}
