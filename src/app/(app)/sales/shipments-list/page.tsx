import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import type { Prisma, Department } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
];

const DEPARTMENT_OPTIONS = [
  "AIR_EXPORT",
  "AIR_IMPORT",
  "LCL_EXPORT",
  "LCL_IMPORT",
  "SEA_EXPORT_FCL",
  "SEA_IMPORT_FCL",
  "TRANSPORTATION",
];

const SHIPMENT_STATUS_OPTIONS = [
  "Booked",
  "Received",
  "Loaded",
  "Sailed",
  "Departed",
  "Arrived",
  "Unloaded",
  "Delivered",
  "Cancelled",
  "Closed",
  "Opened",
  "Picked Up",
  "ROT Received",
  "Ready to Invoice",
];

const EXPORT_DEPARTMENTS: Department[] = ["AIR_EXPORT", "LCL_EXPORT", "SEA_EXPORT_FCL"];
const IMPORT_DEPARTMENTS: Department[] = ["AIR_IMPORT", "LCL_IMPORT", "SEA_IMPORT_FCL"];

// TODO(04): "Type" (All, Export, Import, Transhipment, Transit, Not
// Applicable) is not a stored column; Export/Import are derived from
// Department below. Transhipment/Transit/Not Applicable have no confirmed
// derivation rule, so those options are listed but don't filter anything.
const TYPE_OPTIONS = ["Export", "Import", "Transhipment", "Transit", "Not Applicable"];

// Read-only (05 S-4: no Create button on this list in the reference app).
export default async function ShipmentsListSalesPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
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
  const originId = param(sp, "originId");
  const destinationId = param(sp, "destinationId");
  const shipmentNo = param(sp, "shipmentNo");
  const hblNo = param(sp, "hblNo");
  const jobNo = param(sp, "jobNo");
  const mblNo = param(sp, "mblNo");
  const shipperOrgId = param(sp, "shipperOrgId");
  const consigneeOrgId = param(sp, "consigneeOrgId");
  const createdById = param(sp, "createdById");
  const shipmentStatus = param(sp, "shipmentStatus");
  const type = param(sp, "type");

  const [branches, organizations, users, locations] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.location.findMany({ orderBy: { code: "asc" } }),
  ]);

  // ATD/ATA (actual dates) aren't modeled on Booking (only etd/eta,
  // estimated); mapped to the closest available field — see TODO above.
  const dateColumn =
    dateField === "JOB_DATE"
      ? "jobDate"
      : dateField === "ATD_ETD"
      ? "etd"
      : dateField === "ATA_ETA"
      ? "eta"
      : dateField === "CREATED_DATE"
      ? "createdAt"
      : "shipmentDate";

  const dateRange =
    from || to
      ? {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
        }
      : undefined;

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    ...(dateRange ? { [dateColumn]: dateRange } : {}),
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(originId ? { polId: originId } : {}),
    ...(destinationId ? { podId: destinationId } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
    ...(shipperOrgId ? { parties: { some: { type: "SHIPPER", orgId: shipperOrgId } } } : {}),
    ...(consigneeOrgId ? { parties: { some: { type: "CONSIGNEE", orgId: consigneeOrgId } } } : {}),
    ...(createdById ? { createdById } : {}),
    ...(shipmentStatus ? { shipmentStatus } : {}),
    // Department and Type (Export/Import) both constrain the same column —
    // combined into one AND array so picking both doesn't let one silently
    // overwrite the other.
    AND: [
      ...(department ? [{ department: department as Department }] : []),
      ...(type === "Export" ? [{ department: { in: EXPORT_DEPARTMENTS } }] : []),
      ...(type === "Import" ? [{ department: { in: IMPORT_DEPARTMENTS } }] : []),
    ],
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true },
    orderBy: { shipmentDate: "desc" },
  });

  const filterFields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "from", label: "From" },
    { type: "text", name: "to", label: "To" },
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "department", label: "Department", options: DEPARTMENT_OPTIONS.map((d) => ({ value: d, label: d.replaceAll("_", " ") })) },
    { type: "select", name: "originId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "destinationId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "text", name: "hblNo", label: "HBL / HAWB No." },
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "mblNo", label: "MBL / MAWB No." },
    { type: "select", name: "shipperOrgId", label: "Shipper", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    { type: "select", name: "consigneeOrgId", label: "Consignee", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "shipmentStatus", label: "Shipment Status", options: SHIPMENT_STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
    { type: "select", name: "type", label: "Type", options: TYPE_OPTIONS.map((t) => ({ value: t, label: t })) },
  ];

  // TODO(05 S-1): result-grid columns are not confirmed in 04 (the
  // reference list had no rows at default filters). Reduced to field names
  // already confirmed as filters on this same screen.
  const rows: SearchableRow[] = bookings.map((b) => ({
    key: b.id,
    search: [b.shipmentNo, b.jobNo, b.hblNo, b.mblNo, b.clientOrg.name, b.department, b.shipmentStatus].filter(Boolean).join(" "),
    cells: {
      shipmentNo: b.shipmentNo ?? "—",
      jobNo: b.jobNo ?? "—",
      hblNo: b.hblNo ?? "—",
      mblNo: b.mblNo ?? "—",
      client: b.clientOrg.name,
      department: b.department.replaceAll("_", " "),
      branch: b.branch.name,
      shipmentStatus: b.shipmentStatus ?? "—",
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Shipment List - Sales</h1>
      <FilterPanel
        showDateRange={false}
        fields={filterFields}
        values={{
          dateField,
          from,
          to,
          branchId,
          clientOrgId,
          salesPersonId,
          department,
          originId,
          destinationId,
          shipmentNo,
          hblNo,
          jobNo,
          mblNo,
          shipperOrgId,
          consigneeOrgId,
          createdById,
          shipmentStatus,
          type,
        }}
      />
      <SearchableTable
        columns={[
          { key: "shipmentNo", label: "Shipment No." },
          { key: "jobNo", label: "Job No." },
          { key: "hblNo", label: "HBL / HAWB No." },
          { key: "mblNo", label: "MBL / MAWB No." },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "branch", label: "Created Branch" },
          { key: "shipmentStatus", label: "Shipment Status" },
        ]}
        rows={rows}
        emptyMessage="No shipments match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
