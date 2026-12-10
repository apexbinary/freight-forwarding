import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { generateEdi } from "../../bookings/actions";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md "Shipment - Agent EDI" (page 672, "Agent
// EDI Shipment List") — 37 confirmed result columns. Uses the same
// EdiExport/generateEdi stub as Documentation's other EDI screens (no real
// provider, generation is logged not transmitted) — EdiFormat code
// AGENT100 ("Agent EDI File 100"), the one format id confirmed live.

const DATE_FIELD_OPTIONS = [
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
];

const SHIPMENT_STATUS_OPTIONS = [
  "Booked", "Received", "Loaded", "Sailed", "Departed", "Arrived", "Unloaded",
  "Delivered", "Cancelled", "Closed", "Opened", "Picked Up", "ROT Received", "Ready to Invoice",
];

export default async function AgentEdiPage({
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
  const porId = param(sp, "porId");
  const pofId = param(sp, "pofId");
  const shipmentNo = param(sp, "shipmentNo");
  const hblNo = param(sp, "hblNo");
  const jobNo = param(sp, "jobNo");
  const mblNo = param(sp, "mblNo");
  const shipmentStatus = param(sp, "shipmentStatus");

  const dateColumn =
    dateField === "ATD_ETD" ? "etd" : dateField === "ATA_ETA" ? "eta" : dateField === "CREATED_DATE" ? "createdAt" : dateField === "JOB_DATE" ? "jobDate" : "shipmentDate";

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [branches, clients, locations, users, ediFormat] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.ediFormat.findFirst({ where: { companyId: session.companyId, code: "AGENT100" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    [dateColumn]: { gte: from ? new Date(from) : todayStart, lte: to ? new Date(`${to}T23:59:59.999`) : today },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(porId ? { porId } : {}),
    ...(pofId ? { pofId } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
    ...(shipmentStatus ? { shipmentStatus } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      branch: true,
      por: true,
      pol: true,
      pod: true,
      pof: true,
      vessel: true,
      voyage: true,
      salesPerson: true,
      carrierOrg: true,
      parties: { include: { org: true } },
      containers: true,
      ediExports: { where: { ediFormatId: ediFormat?.id } },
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
    { type: "select", name: "porId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "pofId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "text", name: "hblNo", label: "HBL / HAWB No." },
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "mblNo", label: "MBL / MAWB No." },
    { type: "select", name: "shipmentStatus", label: "Shipment Status", options: SHIPMENT_STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
  ];

  const boundGenerateEdi = ediFormat ? generateEdi : null;

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Agent EDI Shipment List</h1>
      <p className="mb-4 text-sm text-text-dim">Generate and download Agent EDI files (stubbed — logged, not transmitted).</p>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ dateField, from, to, branchId, clientOrgId, salesPersonId, department, porId, pofId, shipmentNo, hblNo, jobNo, mblNo, shipmentStatus }}
      />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "shipmentNo", label: "Shipment No" },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "department", label: "Department" },
            { key: "shipmentStatus", label: "Shipment Status" },
            { key: "jobNo", label: "Job No" },
            { key: "subjobNo", label: "Subjob No" },
            { key: "jobDate", label: "Job Date" },
            { key: "jobStatus", label: "Job Status" },
            { key: "blNo", label: "BL No" },
            { key: "blDate", label: "BL Date" },
            { key: "branch", label: "Branch" },
            { key: "vessel", label: "Vessel" },
            { key: "voyageNo", label: "Voyage No" },
            { key: "salesPerson", label: "Sales Person" },
            { key: "origin", label: "Origin" },
            { key: "pol", label: "POL" },
            { key: "etd", label: "ETD" },
            { key: "pod", label: "POD" },
            { key: "eta", label: "ETA" },
            { key: "destination", label: "Destination" },
            { key: "bkgPcs", label: "Bkg No. of Pcs" },
            { key: "bkgVolume", label: "Bkg Volume" },
            { key: "bkgGrossWeight", label: "Bkg Gross Weight" },
            { key: "pcs", label: "No. of Pcs" },
            { key: "grossWeight", label: "Gross Weight" },
            { key: "volume", label: "Volume" },
            { key: "client", label: "Client" },
            { key: "shipperName", label: "Shipper Name" },
            { key: "consigneeName", label: "Consignee Name" },
            { key: "type", label: "Type" },
            { key: "customerService", label: "Customer Service" },
            { key: "ppCc", label: "PP/CC" },
            { key: "isHazardous", label: "Is Hazardous" },
            { key: "hazardousType", label: "Hazardous Type" },
            { key: "carrierName", label: "Carrier Name" },
            { key: "clientType", label: "Client Type" },
            { key: "createdOn", label: "Created On" },
            { key: "action", label: "" },
          ]}
          rows={shipments.map((b): SearchableRow => {
            const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
            const grossWeight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
            const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
            const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
            const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
            const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";
            return {
              key: b.id,
              search: [b.shipmentNo, b.jobNo, b.hblNo, b.mblNo, b.clientOrg.name].filter(Boolean).join(" "),
              cells: {
                shipmentNo: (
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.shipmentNo}
                  </Link>
                ),
                shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                shipmentStatus: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
                jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
                subjobNo: <span className="text-text-dim">—</span>,
                jobDate: <span className="text-text-dim">{d(b.jobDate)}</span>,
                jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
                blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                blDate: <span className="text-text-dim">{d(b.hblDate)}</span>,
                branch: <span className="text-text-dim">{b.branch.name}</span>,
                vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
                voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
                salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
                origin: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
                pol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                etd: <span className="text-text-dim">{d(b.etd)}</span>,
                pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                eta: <span className="text-text-dim">{d(b.eta)}</span>,
                destination: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
                bkgPcs: <span className="text-text-dim">{b.plannedPcs ?? "—"}</span>,
                bkgVolume: <span className="text-text-dim">{b.volume ? Number(b.volume).toFixed(3) : "—"}</span>,
                bkgGrossWeight: <span className="text-text-dim">{b.grossWeight ? Number(b.grossWeight).toFixed(2) : "—"}</span>,
                pcs: <span className="text-text-dim">{pcs || "—"}</span>,
                grossWeight: <span className="text-text-dim">{grossWeight ? grossWeight.toFixed(2) : "—"}</span>,
                volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
                client: b.clientOrg.name,
                shipperName: <span className="text-text-dim">{shipper ?? "—"}</span>,
                consigneeName: <span className="text-text-dim">{consignee ?? "—"}</span>,
                type: <span className="text-text-dim">{b.department.includes("EXPORT") ? "Export" : b.department.includes("IMPORT") ? "Import" : "Not Applicable"}</span>,
                customerService: <span className="text-text-dim">{b.customerService ?? "—"}</span>,
                ppCc: <span className="text-text-dim">{b.freightTerms ?? "—"}</span>,
                isHazardous: <span className="text-text-dim">{b.haz ? "Yes" : "No"}</span>,
                hazardousType: <span className="text-text-dim">{b.hazType ?? "—"}</span>,
                carrierName: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
                clientType: <span className="text-text-dim">{b.clientOrg.primaryType ?? "—"}</span>,
                createdOn: <span className="text-text-dim">{b.createdAt.toISOString().slice(0, 10)}</span>,
                action:
                  boundGenerateEdi && ediFormat ? (
                    <form action={boundGenerateEdi.bind(null, b.id)}>
                      <input type="hidden" name="ediFormatId" value={ediFormat.id} />
                      <button type="submit" className="text-accent hover:underline">
                        {b.ediExports.length > 0 ? "Re-generate" : "Generate"}
                      </button>
                    </form>
                  ) : null,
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
