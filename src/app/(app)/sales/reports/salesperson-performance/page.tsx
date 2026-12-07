import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { VOUCHER_TYPE_LABELS } from "@/lib/documents/voucherTypes";

const TABS = [
  { key: "new-client-list", label: "New Client List" },
  { key: "shipment-list", label: "Shipment List" },
  { key: "outstanding", label: "Outstanding" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

function money(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 04 Reports-Sales "Salesman Performance Report", opens as "Salesperson
// Performance": 4 tabs (Show All, Call List, New Client List, Shipment
// List, Outstanding). Call List stayed empty even over a wide date
// range in the reference pass, so only the other 3 are built.
export default async function SalespersonPerformancePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const tab = (TABS.some((t) => t.key === param(sp, "tab")) ? param(sp, "tab") : "new-client-list") as TabKey;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const salesPersonId = param(sp, "salesPersonId");

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  const tabQuery = new URLSearchParams();
  tabQuery.set("datePreset", preset);
  if (param(sp, "from")) tabQuery.set("from", param(sp, "from")!);
  if (param(sp, "to")) tabQuery.set("to", param(sp, "to")!);
  if (salesPersonId) tabQuery.set("salesPersonId", salesPersonId);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Salesperson Performance</h1>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), salesPersonId }} />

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

      {tab === "new-client-list" && <NewClientListTab companyId={session.companyId} salesPersonId={salesPersonId} from={from} to={to} />}
      {tab === "shipment-list" && <ShipmentListTab companyId={session.companyId} salesPersonId={salesPersonId} from={from} to={to} />}
      {tab === "outstanding" && <OutstandingTab companyId={session.companyId} salesPersonId={salesPersonId} />}
    </div>
  );
}

async function NewClientListTab({
  companyId,
  salesPersonId,
  from,
  to,
}: {
  companyId: string;
  salesPersonId: string | undefined;
  from: Date;
  to: Date;
}) {
  // "New" client = their earliest-ever booking with this company falls
  // within the selected range.
  const bookings = await prisma.booking.findMany({
    where: { companyId, ...(salesPersonId ? { salesPersonId } : {}) },
    include: { clientOrg: true, createdBy: true, salesPerson: true },
    orderBy: { enquiryDate: "asc" },
  });

  const firstByOrg = new Map<string, (typeof bookings)[number]>();
  for (const b of bookings) {
    if (!firstByOrg.has(b.clientOrgId)) firstByOrg.set(b.clientOrgId, b);
  }

  const newClients = Array.from(firstByOrg.values()).filter((b) => b.enquiryDate >= from && b.enquiryDate <= to);

  return (
    <SearchableTable
      columns={[
        { key: "lineNo", label: "Line No." },
        { key: "clientName", label: "Client Name" },
        { key: "createdBy", label: "Created By" },
        { key: "createdDate", label: "Created Date" },
        { key: "salesperson", label: "Salesperson" },
      ]}
      rows={newClients.map((b, i): SearchableRow => ({
        key: b.id,
        search: b.clientOrg.name,
        cells: {
          lineNo: <span className="text-text-dim">{i + 1}</span>,
          clientName: b.clientOrg.name,
          createdBy: <span className="text-text-dim">{b.createdBy?.username ?? "—"}</span>,
          createdDate: <span className="text-text-dim">{b.enquiryDate.toLocaleDateString()}</span>,
          salesperson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
        },
      }))}
      emptyMessage="No new clients match this filter — try widening the date range."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function ShipmentListTab({
  companyId,
  salesPersonId,
  from,
  to,
}: {
  companyId: string;
  salesPersonId: string | undefined;
  from: Date;
  to: Date;
}) {
  const bookings = await prisma.booking.findMany({
    where: {
      companyId,
      shipmentNo: { not: null },
      shipmentDate: { gte: from, lte: to },
      ...(salesPersonId ? { salesPersonId } : {}),
    },
    include: { salesPerson: true, clientOrg: true, pol: true, pod: true, containers: true, charges: true },
    orderBy: { shipmentDate: "desc" },
  });

  return (
    <SearchableTable
      columns={[
        { key: "salesperson", label: "Salesperson" },
        { key: "department", label: "Department" },
        { key: "client", label: "Client" },
        { key: "shipmentNo", label: "Shipment No." },
        { key: "shipmentDate", label: "Shipment Date" },
        { key: "status", label: "Status" },
        { key: "origin", label: "Origin" },
        { key: "destination", label: "Destination" },
        { key: "gWeight", label: "G.Weight", align: "right" },
        { key: "chargeableUnit", label: "Chargeable Unit", align: "right" },
        { key: "createdOn", label: "Created on" },
        { key: "provisionalExpense", label: "Provisional Expense", align: "right" },
        { key: "provisionalIncome", label: "Provisional Income", align: "right" },
        { key: "provisionalGp", label: "Provisional Gp", align: "right" },
      ]}
      rows={bookings.map((b): SearchableRow => {
        const gWeight = sum(b.containers.map((c) => c.grossWeight));
        const volume = sum(b.containers.map((c) => c.volume));
        const income = sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
        const expense = sum(b.charges.map((c) => Number(c.qty) * Number(c.costRate)));
        return {
          key: b.id,
          search: [b.shipmentNo, b.clientOrg.name].filter(Boolean).join(" "),
          cells: {
            salesperson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
            department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
            client: b.clientOrg.name,
            shipmentNo: <span className="text-text-dim">{b.shipmentNo}</span>,
            shipmentDate: <span className="text-text-dim">{b.shipmentDate!.toLocaleDateString()}</span>,
            status: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
            origin: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
            destination: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
            gWeight: <span className="text-text-dim">{money(gWeight)}</span>,
            chargeableUnit: <span className="text-text-dim">{money(volume)}</span>,
            createdOn: <span className="text-text-dim">{b.createdAt.toLocaleDateString()}</span>,
            provisionalExpense: <span className="text-text-dim">{money(expense)}</span>,
            provisionalIncome: <span className="text-text-dim">{money(income)}</span>,
            provisionalGp: <span className="text-text-dim">{money(income - expense)}</span>,
          },
        };
      })}
      emptyMessage="No shipments match this filter — try widening the date range."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function OutstandingTab({ companyId, salesPersonId }: { companyId: string; salesPersonId: string | undefined }) {
  const vouchers = await prisma.voucher.findMany({
    where: {
      companyId,
      jtmCode: { in: ["SALES_INVOICE", "PURCHASE_INVOICE"] },
      status: { not: "CANCELLED" },
      ...(salesPersonId ? { booking: { salesPersonId } } : {}),
    },
    include: { org: true, branch: true, allocationsReceived: true, booking: { include: { salesPerson: true } } },
    orderBy: { voucherDate: "desc" },
  });

  const rows = vouchers
    .map((v) => {
      const allocated = sum(v.allocationsReceived.map((a) => a.amount));
      const outstanding = Number(v.amount) - allocated;
      return { v, outstanding };
    })
    .filter((r) => r.outstanding > 0.001);

  return (
    <SearchableTable
      columns={[
        { key: "salespersonName", label: "Salesperson Name" },
        { key: "branch", label: "Branch" },
        { key: "voucherType", label: "Voucher Type" },
        { key: "voucherNo", label: "Voucher No." },
        { key: "glDate", label: "GL Date" },
        { key: "organization", label: "Organization" },
        { key: "osLocalAmount", label: "O/S Local Amount", align: "right" },
        { key: "narration", label: "Narration" },
      ]}
      rows={rows.map(({ v, outstanding }): SearchableRow => ({
        key: v.id,
        search: [v.voucherNo, v.org.name].filter(Boolean).join(" "),
        cells: {
          salespersonName: <span className="text-text-dim">{v.booking?.salesPerson?.displayName ?? "—"}</span>,
          branch: <span className="text-text-dim">{v.branch.name}</span>,
          voucherType: <span className="text-text-dim">{VOUCHER_TYPE_LABELS[v.jtmCode]}</span>,
          voucherNo: v.voucherNo,
          glDate: <span className="text-text-dim">{v.glDate ? v.glDate.toLocaleDateString() : v.voucherDate.toLocaleDateString()}</span>,
          organization: <span className="text-text-dim">{v.org.name}</span>,
          osLocalAmount: <span className="text-text-dim">{money(outstanding)}</span>,
          narration: <span className="text-text-dim">{v.remarks ?? "—"}</span>,
        },
      }))}
      emptyMessage="No outstanding vouchers match this filter."
      searchPlaceholder="Refine within these results…"
    />
  );
}
