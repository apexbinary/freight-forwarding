import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAgingByOrganization } from "@/lib/accounts/outstanding";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const VIEWS = [
  { key: "open-job-status", label: "Open Job Status" },
  { key: "pending-claims", label: "Pending Claims" },
  { key: "daily-job-summary", label: "Daily Job Summary" },
  { key: "gp-statistics", label: "GP Statistics" },
  { key: "accounts-receivable", label: "Accounts Receivable Report" },
  { key: "accounts-payable", label: "Accounts Payable Report" },
] as const;
type ViewKey = (typeof VIEWS)[number]["key"];

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

function money(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d: Date | null | undefined) {
  return d ? d.toLocaleDateString() : "—";
}

// 04 M6 "Management Dashboard Reports": a shared filter set (Date Range,
// Branch, Client, Sales Person, Department) feeding the default "Open Job
// Status" 36-column grid plus 5 confirmed dialog sub-reports. The
// reference implements the sub-reports as modal dialogs over the same
// filters; this clone implements them as tab-switched views on one page
// instead, since that matches this codebase's server-rendered-report
// convention rather than introducing client-side modals used nowhere
// else. Open Leads / Open Enquiry Report / Invoice Status Report are
// skipped — 04 recorded no columns for any of them (spinner never
// resolved in the reference pass).
export default async function ManagementDashboardReportsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const view = (VIEWS.some((v) => v.key === param(sp, "view")) ? param(sp, "view") : "open-job-status") as ViewKey;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");

  const [branches, clients, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
  ];

  const filterParams = new URLSearchParams();
  if (from) filterParams.set("from", from);
  if (to) filterParams.set("to", to);
  if (branchId) filterParams.set("branchId", branchId);
  if (clientOrgId) filterParams.set("clientOrgId", clientOrgId);
  if (salesPersonId) filterParams.set("salesPersonId", salesPersonId);
  if (department) filterParams.set("department", department);
  const filterQuery = filterParams.toString();

  const bookingWhere: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(from || to
      ? {
          enquiryDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
          },
        }
      : {}),
  };

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Management Dashboard Reports</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, branchId, clientOrgId, salesPersonId, department }} />

      <div className="mb-4 flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={`?view=${v.key}${filterQuery ? `&${filterQuery}` : ""}`}
            className={`rounded-md px-3 py-1.5 text-sm ${
              v.key === view ? "bg-accent text-white" : "border border-border text-text-dim hover:bg-bg-1"
            }`}
          >
            {v.label}
          </Link>
        ))}
      </div>

      {view === "open-job-status" && <OpenJobStatusView companyId={session.companyId} bookingWhere={bookingWhere} />}
      {view === "pending-claims" && <PendingClaimsView bookingWhere={bookingWhere} />}
      {view === "daily-job-summary" && <DailyJobSummaryView bookingWhere={bookingWhere} />}
      {view === "gp-statistics" && <GpStatisticsView bookingWhere={bookingWhere} />}
      {view === "accounts-receivable" && <AccountsReceivableView companyId={session.companyId} clientOrgId={clientOrgId} />}
      {view === "accounts-payable" && <AccountsPayableView companyId={session.companyId} clientOrgId={clientOrgId} />}
    </div>
  );
}

async function OpenJobStatusView({ companyId, bookingWhere }: { companyId: string; bookingWhere: Prisma.BookingWhereInput }) {
  const [bookings, agingByOrg] = await Promise.all([
    prisma.booking.findMany({
      where: bookingWhere,
      include: {
        branch: true,
        salesPerson: true,
        clientOrg: true,
        pol: true,
        pod: true,
        voyage: true,
        carrierOrg: true,
        parties: { include: { org: true } },
        containers: { include: { containerType: true } },
        charges: true,
        vouchers: { where: { jtmCode: "SALES_INVOICE" } },
      },
      orderBy: { enquiryDate: "desc" },
    }),
    getAgingByOrganization(companyId, "SALES_INVOICE"),
  ]);

  const rows: SearchableRow[] = bookings.map((b) => {
    const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
    const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
    const deliveryAgent = b.parties.find((p) => p.type === "DELIVERY_AGENT")?.org.name;
    const containerLabel = b.containers.map((c) => `${c.containerNo ?? "—"} (${c.containerType?.isoCode ?? "—"})`).join(", ");
    const pcs = sum(b.containers.map((c) => c.pcs));
    const sale = sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
    const cost = sum(b.charges.map((c) => Number(c.qty) * Number(c.costRate)));
    const gp = sale - cost;
    const gpPct = sale ? (gp / sale) * 100 : null;
    const invoiceStatus = b.vouchers.some((v) => v.status === "POSTED")
      ? "Invoiced"
      : b.vouchers.length > 0
        ? "Draft"
        : "Not Invoiced";
    const aging = agingByOrg.get(b.clientOrgId)?.buckets;

    return {
      key: b.id,
      search: [b.enquiryNo, b.jobNo, b.shipmentNo, b.clientOrg.name].filter(Boolean).join(" "),
      cells: {
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
        salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
        enquiryNo: (
          <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
            {b.enquiryNo}
          </Link>
        ),
        shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
        shipmentDate: <span className="text-text-dim">{fmtDate(b.shipmentDate)}</span>,
        jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
        jobDate: <span className="text-text-dim">{fmtDate(b.jobDate)}</span>,
        client: b.clientOrg.name,
        pol: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
        pod: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
        remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
        blAwbNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
        airlinesVoyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
        vehicleNumber: <span className="text-text-dim">{b.vehicleNumber ?? "—"}</span>,
        voyageAirlineBookingNumber: <span className="text-text-dim">{b.carrierBookingNo ?? "—"}</span>,
        shippingLine: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
        eta: <span className="text-text-dim">{fmtDate(b.eta)}</span>,
        ata: <span className="text-text-dim">{fmtDate(b.ata)}</span>,
        shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
        consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
        deliveryAgent: <span className="text-text-dim">{deliveryAgent ?? "—"}</span>,
        kpiName: <span className="text-text-dim">{b.latestKpiStatus ?? "—"}</span>,
        kpiLastUpdate: <span className="text-text-dim">{fmtDate(b.latestKpiUpdateDate)}</span>,
        containerNoType: <span className="text-text-dim">{containerLabel || "—"}</span>,
        noOfPieces: <span className="text-text-dim">{pcs || "—"}</span>,
        chargeableUnit: <span className="text-text-dim">KG</span>,
        invoiceStatus: <span className="text-text-dim">{invoiceStatus}</span>,
        clientOs30: (
          <span className="text-text-dim">
            {money((aging?.os31to60 ?? 0) + (aging?.os61to90 ?? 0) + (aging?.os91to120 ?? 0) + (aging?.os121to150 ?? 0) + (aging?.os151above ?? 0))}
          </span>
        ),
        clientOs60: <span className="text-text-dim">{money((aging?.os61to90 ?? 0) + (aging?.os91to120 ?? 0) + (aging?.os121to150 ?? 0) + (aging?.os151above ?? 0))}</span>,
        clientOsTotal: <span className="text-text-dim">{money(aging?.osTotal ?? 0)}</span>,
        gpAmount: <span className="text-text-dim">{money(gp)}</span>,
        gpPct: <span className="text-text-dim">{gpPct !== null ? `${gpPct.toFixed(1)}%` : "—"}</span>,
        operationsRemarks: <span className="text-text-dim">{b.operationsRemarks ?? "—"}</span>,
        doDate: <span className="text-text-dim">{fmtDate(b.doDate)}</span>,
        proofOfDelivery: <span className="text-text-dim">{b.proofOfDelivery ?? "—"}</span>,
      },
    };
  });

  return (
    <SearchableTable
      columns={[
        { key: "branch", label: "Branch" },
        { key: "department", label: "Department" },
        { key: "salesPerson", label: "Sales Person" },
        { key: "enquiryNo", label: "Enquiry No" },
        { key: "shipmentNo", label: "Shipment No" },
        { key: "shipmentDate", label: "Shipment Date" },
        { key: "jobNo", label: "Job No" },
        { key: "jobDate", label: "Job Date" },
        { key: "client", label: "Client" },
        { key: "pol", label: "POL" },
        { key: "pod", label: "POD" },
        { key: "remarks", label: "Remarks" },
        { key: "blAwbNo", label: "BL /AWB No." },
        { key: "airlinesVoyageNo", label: "Airlines/Voyage No." },
        { key: "vehicleNumber", label: "Vehicle Number" },
        { key: "voyageAirlineBookingNumber", label: "Voyage / Airline Booking Number" },
        { key: "shippingLine", label: "Shipping Line" },
        { key: "eta", label: "ETA" },
        { key: "ata", label: "ATA" },
        { key: "shipper", label: "Shipper" },
        { key: "consignee", label: "Consignee" },
        { key: "deliveryAgent", label: "Delivery Agent" },
        { key: "kpiName", label: "KPI Name" },
        { key: "kpiLastUpdate", label: "KPI Last Update" },
        { key: "containerNoType", label: "Container No./Type" },
        { key: "noOfPieces", label: "No of pieces", align: "right" },
        { key: "chargeableUnit", label: "Chargeable Unit" },
        { key: "invoiceStatus", label: "Invoice Status" },
        { key: "clientOs30", label: "Client O/S > 30 days (INR)", align: "right" },
        { key: "clientOs60", label: "Client O/S > 60 days (INR)", align: "right" },
        { key: "clientOsTotal", label: "Client O/S (INR)", align: "right" },
        { key: "gpAmount", label: "GP Amount (P.GP) (INR)", align: "right" },
        { key: "gpPct", label: "P GP %", align: "right" },
        { key: "operationsRemarks", label: "Operations Remarks" },
        { key: "doDate", label: "DO Date" },
        { key: "proofOfDelivery", label: "Proof Of Delivery" },
      ]}
      rows={rows}
      emptyMessage="No jobs match this filter — try widening the date range."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function PendingClaimsView({ bookingWhere }: { bookingWhere: Prisma.BookingWhereInput }) {
  const bookings = await prisma.booking.findMany({
    where: { ...bookingWhere, claimDate: { not: null } },
    include: { clientOrg: true },
    orderBy: { claimDate: "desc" },
  });

  return (
    <SearchableTable
      columns={[
        { key: "client", label: "Client Name" },
        { key: "jobNo", label: "Job Number" },
        { key: "jobCreatedDate", label: "Job Created Date" },
        { key: "department", label: "Department" },
        { key: "boeNo", label: "BOE No" },
        { key: "claimDate", label: "Claim Date" },
        { key: "shipmentNo", label: "Shipment No." },
        { key: "shipmentDate", label: "Shipment Date" },
      ]}
      rows={bookings.map(
        (b): SearchableRow => ({
          key: b.id,
          search: [b.clientOrg.name, b.jobNo, b.shipmentNo].filter(Boolean).join(" "),
          cells: {
            client: b.clientOrg.name,
            jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
            jobCreatedDate: <span className="text-text-dim">{fmtDate(b.createdAt)}</span>,
            department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
            boeNo: <span className="text-text-dim">{b.boeNo ?? "—"}</span>,
            claimDate: <span className="text-text-dim">{fmtDate(b.claimDate)}</span>,
            shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
            shipmentDate: <span className="text-text-dim">{fmtDate(b.shipmentDate)}</span>,
          },
        })
      )}
      emptyMessage="No pending claims match this filter."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function DailyJobSummaryView({ bookingWhere }: { bookingWhere: Prisma.BookingWhereInput }) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  // Independent of the shared date-range filter — this metric is always
  // "today vs previously", per 04's own column names.
  const { enquiryDate: _enquiryDate, ...scopeWhere } = bookingWhere as Record<string, unknown>;
  void _enquiryDate;

  const [previousOpened, todayOpened, todayClosed] = await Promise.all([
    prisma.booking.count({
      where: { ...scopeWhere, jobNo: { not: null }, jobDate: { lt: todayStart }, OR: [{ jobClosedDate: null }, { jobClosedDate: { gte: todayStart } }] },
    }),
    prisma.booking.count({ where: { ...scopeWhere, jobNo: { not: null }, jobDate: { gte: todayStart, lte: todayEnd } } }),
    prisma.booking.count({ where: { ...scopeWhere, jobClosedDate: { gte: todayStart, lte: todayEnd } } }),
  ]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 max-w-2xl">
      <div className="rounded-lg border border-border bg-bg-1 p-4">
        <div className="text-2xl font-semibold text-text">{previousOpened}</div>
        <div className="text-sm text-text-dim">Previous Opened Jobs</div>
      </div>
      <div className="rounded-lg border border-border bg-bg-1 p-4">
        <div className="text-2xl font-semibold text-text">{todayOpened}</div>
        <div className="text-sm text-text-dim">Today Opened Jobs</div>
      </div>
      <div className="rounded-lg border border-border bg-bg-1 p-4">
        <div className="text-2xl font-semibold text-text">{todayClosed}</div>
        <div className="text-sm text-text-dim">Today Closed Jobs</div>
      </div>
    </div>
  );
}

async function GpStatisticsView({ bookingWhere }: { bookingWhere: Prisma.BookingWhereInput }) {
  const bookings = await prisma.booking.findMany({ where: bookingWhere, select: { department: true, charges: true } });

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

async function AccountsReceivableView({ companyId, clientOrgId }: { companyId: string; clientOrgId: string | undefined }) {
  const agingByOrg = await getAgingByOrganization(companyId, "SALES_INVOICE");
  const entries = Array.from(agingByOrg.entries()).filter(([orgId]) => !clientOrgId || orgId === clientOrgId);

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
        { key: "salesPerson", label: "Salesperson Name" },
        { key: "os", label: "O/S Amount", align: "right" },
        { key: "creditDays", label: "Credit Days", align: "right" },
        { key: "creditAmount", label: "Credit Amount", align: "right" },
        { key: "b0to30", label: "0 To 30", align: "right" },
        { key: "b31to60", label: "31 To 60", align: "right" },
        { key: "b61to90", label: "61 To 90", align: "right" },
        { key: "b91to120", label: "91 To 120", align: "right" },
        { key: "b121to150", label: "121 To 150", align: "right" },
        { key: "b151above", label: "151 Above", align: "right" },
      ]}
      rows={entries.map(([orgId, { org, buckets }]): SearchableRow => ({
        key: orgId,
        search: org.name,
        cells: {
          org: org.name,
          salesPerson: <span className="text-text-dim">{salesPersonByOrg.get(orgId) ?? "—"}</span>,
          os: <span className="text-text-dim">{money(buckets.osTotal)}</span>,
          creditDays: <span className="text-text-dim">{org.creditDays ?? "—"}</span>,
          creditAmount: <span className="text-text-dim">{org.creditLimit ? money(Number(org.creditLimit)) : "—"}</span>,
          b0to30: <span className="text-text-dim">{money(buckets.os0to30)}</span>,
          b31to60: <span className="text-text-dim">{money(buckets.os31to60)}</span>,
          b61to90: <span className="text-text-dim">{money(buckets.os61to90)}</span>,
          b91to120: <span className="text-text-dim">{money(buckets.os91to120)}</span>,
          b121to150: <span className="text-text-dim">{money(buckets.os121to150)}</span>,
          b151above: <span className="text-text-dim">{money(buckets.os151above)}</span>,
        },
      }))}
      emptyMessage="No outstanding receivables."
      searchPlaceholder="Refine within these results…"
    />
  );
}

async function AccountsPayableView({ companyId, clientOrgId }: { companyId: string; clientOrgId: string | undefined }) {
  const agingByOrg = await getAgingByOrganization(companyId, "PURCHASE_INVOICE");
  const entries = Array.from(agingByOrg.entries()).filter(([orgId]) => !clientOrgId || orgId === clientOrgId);

  return (
    <SearchableTable
      columns={[
        { key: "org", label: "Organization" },
        { key: "os", label: "O/S Amount", align: "right" },
        { key: "creditDays", label: "Credit Days", align: "right" },
        { key: "creditAmount", label: "Credit Amount", align: "right" },
        { key: "b0to30", label: "0 To 30", align: "right" },
        { key: "b31to60", label: "31 To 60", align: "right" },
        { key: "b61to90", label: "61 To 90", align: "right" },
        { key: "b91to120", label: "91 To 120", align: "right" },
        { key: "b121to150", label: "121 To 150", align: "right" },
        { key: "b151above", label: "151 Above", align: "right" },
      ]}
      rows={entries.map(([orgId, { org, buckets }]): SearchableRow => ({
        key: orgId,
        search: org.name,
        cells: {
          org: org.name,
          os: <span className="text-text-dim">{money(buckets.osTotal)}</span>,
          creditDays: <span className="text-text-dim">{org.creditDays ?? "—"}</span>,
          creditAmount: <span className="text-text-dim">{org.creditLimit ? money(Number(org.creditLimit)) : "—"}</span>,
          b0to30: <span className="text-text-dim">{money(buckets.os0to30)}</span>,
          b31to60: <span className="text-text-dim">{money(buckets.os31to60)}</span>,
          b61to90: <span className="text-text-dim">{money(buckets.os61to90)}</span>,
          b91to120: <span className="text-text-dim">{money(buckets.os91to120)}</span>,
          b121to150: <span className="text-text-dim">{money(buckets.os121to150)}</span>,
          b151above: <span className="text-text-dim">{money(buckets.os151above)}</span>,
        },
      }))}
      emptyMessage="No outstanding payables."
      searchPlaceholder="Refine within these results…"
    />
  );
}
