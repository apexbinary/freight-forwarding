import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, EnquiryStatus, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md "Pricing Dashboard" (`PRICING_DASHBOARD`)
// — Enquiry Status here is confirmed wider (17 values) than Enquiry Sheet's
// own list, same underlying `enquiryStatus` column (EnquiryStatus enum
// extended 09-Dec-2026 to carry the extra values). Two tabs in the
// reference: Open Enquiry Report (table, built below) and a quotation
// status-wise pie chart — this clone has no charting library anywhere
// (Management Dashboard uses plain CSS bars for all its "charts"), so the
// second tab is a bar breakdown instead of a pie, same substitution.

const STATUS_OPTIONS: { value: EnquiryStatus; label: string }[] = [
  { value: "CREATED", label: "Created" },
  { value: "DRAFT", label: "Draft" },
  { value: "VERIFIED", label: "Verified" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "SENT_FOR_REVIEW", label: "Sent for review" },
  { value: "QUOTED", label: "Quoted" },
  { value: "FOLLOW_UP_1", label: "Follow-up 1" },
  { value: "FOLLOW_UP_2", label: "Follow-up 2" },
  { value: "FOLLOW_UP_3", label: "Follow-up 3" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "LOST", label: "Lost" },
  { value: "BUDGETARY", label: "Budgetary" },
  { value: "FLOATED", label: "Floated" },
  { value: "NO_RESPONSE", label: "No response" },
];

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="w-40 shrink-0 truncate text-sm text-text-dim" title={label}>
        {label}
      </div>
      <div className="flex-1 rounded-sm bg-bg-2">
        <div className="h-2.5 rounded-sm bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <div className="w-10 shrink-0 text-right text-sm text-text">{value}</div>
    </div>
  );
}

export default async function PricingDashboardPage({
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
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const enquiryNo = param(sp, "enquiryNo");
  const createdById = param(sp, "createdById");
  const status = param(sp, "status");

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const [branches, clients, locations, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    enquiryDate: { gte: from ? new Date(from) : todayStart, lte: to ? new Date(`${to}T23:59:59.999`) : todayEnd },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(enquiryNo ? { enquiryNo: { contains: enquiryNo, mode: "insensitive" } } : {}),
    ...(createdById ? { createdById } : {}),
    ...(status ? { enquiryStatus: status as EnquiryStatus } : {}),
  };

  const [enquiries, statusCounts] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        clientOrg: true,
        branch: true,
        pol: true,
        pod: true,
        createdBy: true,
        salesPerson: true,
        containers: true,
        quotations: { orderBy: { createdAt: "asc" }, take: 1 },
      },
      orderBy: { enquiryDate: "desc" },
    }),
    prisma.booking.groupBy({
      by: ["enquiryStatus"],
      where: { companyId: session.companyId },
      _count: { _all: true },
    }),
  ]);

  const countByStatus = new Map(statusCounts.map((s) => [s.enquiryStatus, s._count._all]));
  const maxCount = Math.max(1, ...statusCounts.map((s) => s._count._all));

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
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map(
        (d) => ({ value: d, label: d.replaceAll("_", " ") })
      ),
    },
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "enquiryNo", label: "Enquiry No" },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "status", label: "Enquiry Status", options: STATUS_OPTIONS },
  ];

  const rows: SearchableRow[] = enquiries.map((b) => {
    const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
    const weight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
    const quote = b.quotations[0];

    return {
      key: b.id,
      search: [b.enquiryNo, b.clientOrg.name, b.enquiryStatus, b.shipmentNo, b.jobNo].filter(Boolean).join(" "),
      cells: {
        client: b.clientOrg.name,
        branchName: <span className="text-text-dim">{b.branch.name}</span>,
        enquiryNo: (
          <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
            {b.enquiryNo}
          </Link>
        ),
        date: <span className="text-text-dim">{b.enquiryDate.toISOString().slice(0, 10)}</span>,
        quoteStatus: <span className="text-text-dim">{b.enquiryStatus.replaceAll("_", " ")}</span>,
        userName: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
        salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
        department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
        quoteNo: <span className="text-text-dim">{quote?.quoteNo ?? "—"}</span>,
        shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
        jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
        origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
        destination: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
        remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
        createdDate: <span className="text-text-dim">{b.createdAt.toISOString().slice(0, 10)}</span>,
        createdOn: <span className="text-text-dim">{b.createdAt.toLocaleString()}</span>,
        quoteGivenTime: <span className="text-text-dim">{quote ? quote.createdAt.toLocaleTimeString() : "—"}</span>,
        jobDate: <span className="text-text-dim">{b.jobDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        createdBy: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
        volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
        weight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
        noOfContainers: <span className="text-text-dim">{b.containers.length || "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Pricing Dashboard</h1>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ from, to, branchId, clientOrgId, salesPersonId, department, polId, podId, enquiryNo, createdById, status }}
      />

      <section className="mb-8 max-w-xl rounded-lg border border-border bg-bg-1 p-4">
        <h2 className="mb-3 text-sm font-semibold text-text">Quotation Status-wise Statistics</h2>
        <div className="space-y-2">
          {STATUS_OPTIONS.map((s) => (
            <Bar key={s.value} label={s.label} value={countByStatus.get(s.value) ?? 0} max={maxCount} />
          ))}
        </div>
      </section>

      <h2 className="mb-2 text-sm font-semibold text-text">Open Enquiry Report</h2>
      <SearchableTable
        columns={[
          { key: "client", label: "Client" },
          { key: "branchName", label: "Branch Name" },
          { key: "enquiryNo", label: "Enquiry No" },
          { key: "date", label: "Date" },
          { key: "quoteStatus", label: "Quote Status" },
          { key: "userName", label: "User Name" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "department", label: "Department" },
          { key: "quoteNo", label: "Quote No" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "jobNo", label: "Job No" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
          { key: "remarks", label: "Remarks" },
          { key: "createdDate", label: "Created Date" },
          { key: "createdOn", label: "Created On" },
          { key: "quoteGivenTime", label: "Quote Given Time" },
          { key: "jobDate", label: "Job Date" },
          { key: "createdBy", label: "Created By" },
          { key: "volume", label: "Volume" },
          { key: "weight", label: "Weight" },
          { key: "noOfContainers", label: "No Of Containers" },
        ]}
        rows={rows}
        emptyMessage="No enquiries match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
