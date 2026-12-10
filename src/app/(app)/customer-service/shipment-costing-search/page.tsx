import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md "Shipment Costing Search" (page 651) — 34
// confirmed result columns, "a subset of All Shipments" per its own note.
// The reference app's per-row "Selected Shipment No." costing panel (its
// own fields were never opened live, per the same notes entry) isn't
// modeled here — nothing confirmed to build against.

const DATE_FIELD_OPTIONS = [
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
];

const STATUS_OPTIONS = [
  "Booked", "Received", "Loaded", "Sailed", "Departed", "Arrived", "Unloaded",
  "Delivered", "Cancelled", "Closed", "Opened", "Picked Up", "ROT Received", "Ready to Invoice",
];

const TYPE_OPTIONS = ["Export", "Import", "Transhipment", "Transit", "Not Applicable"];

export default async function ShipmentCostingSearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "SHIPMENT_DATE";
  const from = param(sp, "from");
  const to = param(sp, "to");
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const shipmentNo = param(sp, "shipmentNo");
  const shipperOrgId = param(sp, "shipperOrgId");
  const consigneeOrgId = param(sp, "consigneeOrgId");
  const createdById = param(sp, "createdById");
  const status = param(sp, "status");
  const type = param(sp, "type");

  const dateColumn =
    dateField === "ATD_ETD" ? "etd" : dateField === "ATA_ETA" ? "eta" : dateField === "CREATED_DATE" ? "createdAt" : dateField === "JOB_DATE" ? "jobDate" : "shipmentDate";

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [branches, clients, locations, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    [dateColumn]: { gte: from ? new Date(from) : todayStart, lte: to ? new Date(`${to}T23:59:59.999`) : today },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(shipperOrgId ? { parties: { some: { type: "SHIPPER", orgId: shipperOrgId } } } : {}),
    ...(consigneeOrgId ? { parties: { some: { type: "CONSIGNEE", orgId: consigneeOrgId } } } : {}),
    ...(createdById ? { createdById } : {}),
    ...(status ? { shipmentStatus: status } : {}),
    ...(type === "Transhipment" ? { isTranshipment: true } : {}),
    ...(type === "Export" ? { department: { in: ["AIR_EXPORT", "LCL_EXPORT", "SEA_EXPORT_FCL"] } } : {}),
    ...(type === "Import" ? { department: { in: ["AIR_IMPORT", "LCL_IMPORT", "SEA_IMPORT_FCL"] } } : {}),
    ...(type === "Not Applicable" ? { department: "TRANSPORTATION" } : {}),
    ...(type === "Transit" ? { id: "__none__" } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      branch: true,
      pol: true,
      pod: true,
      vessel: true,
      voyage: true,
      salesPerson: true,
      createdBy: true,
      containers: true,
      charges: { include: { saleVoucher: true } },
    },
    orderBy: { [dateColumn]: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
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
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "select", name: "shipperOrgId", label: "Shipper", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "consigneeOrgId", label: "Consignee", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "status", label: "Status", options: STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
    { type: "select", name: "type", label: "Type", options: TYPE_OPTIONS.map((t) => ({ value: t, label: t })) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Shipment Costing Search</h1>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ dateField, from, to, branchId, clientOrgId, salesPersonId, department, polId, podId, shipmentNo, shipperOrgId, consigneeOrgId, createdById, status, type }}
      />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "origin", label: "Origin" },
            { key: "client", label: "Client" },
            { key: "destination", label: "Destination" },
            { key: "shipmentNo", label: "Shipment No." },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "branch", label: "Branch" },
            { key: "shipmentStatus", label: "Shipment Status" },
            { key: "department", label: "Department" },
            { key: "jobNo", label: "Job No." },
            { key: "subjobNo", label: "Subjob No." },
            { key: "jobDate", label: "Job Date" },
            { key: "jobStatus", label: "Job Status" },
            { key: "voucherNo", label: "Voucher No" },
            { key: "blNo", label: "BL No." },
            { key: "blDate", label: "BL Date" },
            { key: "vessel", label: "Vessel" },
            { key: "voyageNo", label: "Voyage No." },
            { key: "salesPerson", label: "Sales Person" },
            { key: "pol", label: "POL" },
            { key: "pod", label: "POD" },
            { key: "etd", label: "ETD" },
            { key: "eta", label: "ETA" },
            { key: "pcs", label: "No. of Pcs" },
            { key: "grossWeight", label: "Gross Weight" },
            { key: "volume", label: "Volume" },
            { key: "pSale", label: "P.Sale" },
            { key: "pCost", label: "P.Cost" },
            { key: "pGp", label: "P.GP" },
            { key: "createdOn", label: "Created On" },
            { key: "ppCc", label: "PP/CC" },
            { key: "hazardous", label: "Hazardous" },
            { key: "hazardousType", label: "Hazardous Type" },
            { key: "createdUser", label: "Created User" },
            { key: "remarks", label: "Remarks" },
          ]}
          rows={shipments.map((b): SearchableRow => {
            const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
            const grossWeight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
            const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
            const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
            const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
            const voucherNo = b.charges.find((c) => c.saleVoucher)?.saleVoucher?.voucherNo;
            const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";
            return {
              key: b.id,
              search: [b.shipmentNo, b.jobNo, b.clientOrg.name, b.shipmentStatus].filter(Boolean).join(" "),
              cells: {
                origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                client: b.clientOrg.name,
                destination: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                shipmentNo: (
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.shipmentNo}
                  </Link>
                ),
                shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
                branch: <span className="text-text-dim">{b.branch.name}</span>,
                shipmentStatus: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
                subjobNo: <span className="text-text-dim">—</span>,
                jobDate: <span className="text-text-dim">{d(b.jobDate)}</span>,
                jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
                voucherNo: <span className="text-text-dim">{voucherNo ?? "—"}</span>,
                blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                blDate: <span className="text-text-dim">{d(b.hblDate)}</span>,
                vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
                voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
                salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
                pol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                etd: <span className="text-text-dim">{d(b.etd)}</span>,
                eta: <span className="text-text-dim">{d(b.eta)}</span>,
                pcs: <span className="text-text-dim">{pcs || "—"}</span>,
                grossWeight: <span className="text-text-dim">{grossWeight ? grossWeight.toFixed(2) : "—"}</span>,
                volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
                pSale: <span className="text-text-dim">{sale ? sale.toFixed(2) : "—"}</span>,
                pCost: <span className="text-text-dim">{cost ? cost.toFixed(2) : "—"}</span>,
                pGp: <span className="text-text-dim">{sale || cost ? (sale - cost).toFixed(2) : "—"}</span>,
                createdOn: <span className="text-text-dim">{b.createdAt.toISOString().slice(0, 10)}</span>,
                ppCc: <span className="text-text-dim">{b.freightTerms ?? "—"}</span>,
                hazardous: <span className="text-text-dim">{b.haz ? "Yes" : "No"}</span>,
                hazardousType: <span className="text-text-dim">{b.hazType ?? "—"}</span>,
                createdUser: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
                remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
              },
            };
          })}
          emptyMessage="No shipments match this filter — try widening the date range."
          searchPlaceholder="Refine within these results…"
        />
      </div>
    </div>
  );
}
