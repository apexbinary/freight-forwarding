import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import type { Prisma, Department } from "@/generated/prisma/client";

// 04-reference-field-inventory.md M7a "All Shipment summary based on G/L
// date" (page 667, "List of Bookings") — same filter set as Sales'
// Shipment List-Sales (src/app/(app)/sales/shipments-list/page.tsx), GL/
// shipment-date anchored, with its own confirmed column list. Read-only
// (no Create button in the reference app).

const SHIPMENT_STATUS_OPTIONS = [
  "Booked", "Received", "Loaded", "Sailed", "Departed", "Arrived", "Unloaded",
  "Delivered", "Cancelled", "Closed", "Opened", "Picked Up", "ROT Received", "Ready to Invoice",
];

const EXPORT_DEPARTMENTS: Department[] = ["AIR_EXPORT", "LCL_EXPORT", "SEA_EXPORT_FCL"];
const IMPORT_DEPARTMENTS: Department[] = ["AIR_IMPORT", "LCL_IMPORT", "SEA_IMPORT_FCL"];

// Deterministic from the already-confirmed Department value — not invented
// per-row data. LCL is sea-consolidated cargo, so it maps to SEA like FCL.
function modeOf(department: Department): string {
  if (department.startsWith("AIR")) return "AIR";
  if (department === "TRANSPORTATION") return "ROAD";
  return "SEA";
}

// ISO 6346 container size code: the isoCode's first digit is the length in
// feet/10 (e.g. "22G1" = 20ft, "42G1" = 40ft) — a fixed industry convention,
// not app-specific guesswork.
function isTeuSize(isoCode: string | undefined, digit: "2" | "4"): boolean {
  return (isoCode ?? "").startsWith(digit);
}

export default async function AllShipmentSummaryPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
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

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to
      ? {
          jobDate: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
          },
        }
      : {}),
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
    AND: [
      ...(department ? [{ department: department as Department }] : []),
      ...(type === "Export" ? [{ department: { in: EXPORT_DEPARTMENTS } }] : []),
      ...(type === "Import" ? [{ department: { in: IMPORT_DEPARTMENTS } }] : []),
    ],
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      branch: true,
      pol: true,
      pod: true,
      carrierOrg: true,
      salesPerson: true,
      parties: { include: { org: true } },
      containers: { include: { containerType: true } },
      charges: true,
      childShipments: { select: { id: true } },
    },
    orderBy: { jobDate: "desc" },
  });

  const filterFields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From (Job/GL Date)" },
    { type: "text", name: "to", label: "To" },
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "department", label: "Department", options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({ value: d, label: d.replaceAll("_", " ") })) },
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
    { type: "select", name: "type", label: "Type", options: ["Export", "Import", "Transhipment", "Transit", "Not Applicable"].map((t) => ({ value: t, label: t })) },
  ];

  const rows: SearchableRow[] = bookings.map((b) => {
    const weight = b.containers.reduce((sum, c) => sum + Number(c.grossWeight ?? 0), 0);
    const volume = b.containers.reduce((sum, c) => sum + Number(c.volume ?? 0), 0);
    const teu = b.containers.reduce((sum, c) => sum + Number(c.containerType?.teu ?? 0), 0);
    const twentyFt = b.containers.filter((c) => isTeuSize(c.containerType?.isoCode, "2")).length;
    const fortyFt = b.containers.filter((c) => isTeuSize(c.containerType?.isoCode, "4")).length;
    const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org;
    const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org;
    const agent = b.parties.find((p) => p.type === "AGENT")?.org;
    // Sale/Cost have a single rate in this schema (no separate provisional
    // vs. actual column — see 04 M7a's own note that P and A values were
    // identical in the reference sample). Computed once, shown for both.
    const sale = b.charges.reduce((sum, c) => sum + Number(c.qty) * Number(c.saleRate), 0);
    const cost = b.charges.reduce((sum, c) => sum + Number(c.qty) * Number(c.costRate), 0);
    const profit = sale - cost;

    return {
      key: b.id,
      search: [b.jobNo, b.shipmentNo, b.hblNo, b.mblNo, b.clientOrg.name, b.shipmentStatus].filter(Boolean).join(" "),
      cells: {
        jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
        // TODO(04 M7a): "Job Local Ref" has no modeled field — meaning and
        // format aren't confirmed.
        jobLocalRef: <span className="text-text-dim">—</span>,
        mode: <span className="text-text-dim">{modeOf(b.department)}</span>,
        serviceType: <span className="text-text-dim">{b.serviceType ?? "—"}</span>,
        jobDate: <span className="text-text-dim">{b.jobDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
        status: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
        client: b.clientOrg.name,
        hblNoDate: <span className="text-text-dim">{b.hblNo ? `${b.hblNo} / ${b.hblDate?.toISOString().slice(0, 10) ?? "—"}` : "—"}</span>,
        noOfSubjobs: <span className="text-text-dim">{b.childShipments.length}</span>,
        mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
        carrierName: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
        shipmentServiceType: <span className="text-text-dim">{b.serviceType ?? "—"}</span>,
        modeOfTransportation: <span className="text-text-dim">{modeOf(b.department)}</span>,
        destination: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
        destEta: <span className="text-text-dim">{b.eta?.toISOString().slice(0, 10) ?? "—"}</span>,
        // TODO(04 M7a): "Discharge"/"Disch. ATA" aren't distinguished from
        // Destination/ETA in this schema — the single pod/eta fields serve
        // both.
        discharge: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
        dischAta: <span className="text-text-dim">{b.eta?.toISOString().slice(0, 10) ?? "—"}</span>,
        jobClosedDate: <span className="text-text-dim">{b.jobClosedDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        salesperson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
        agent: <span className="text-text-dim">{agent?.name ?? "—"}</span>,
        load: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
        loadAtd: <span className="text-text-dim">{b.etd?.toISOString().slice(0, 10) ?? "—"}</span>,
        origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
        consignee: <span className="text-text-dim">{consignee?.name ?? "—"}</span>,
        shipperCode: <span className="text-text-dim">{shipper?.code ?? "—"}</span>,
        shipper: <span className="text-text-dim">{shipper?.name ?? "—"}</span>,
        weight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
        weightUnit: <span className="text-text-dim">KG</span>,
        volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
        volumeUnit: <span className="text-text-dim">CBM</span>,
        // TODO(04 M7a): "Chargeable Value"/"Chargeable Unit" need a
        // weight-vs-volume chargeable formula that isn't confirmed anywhere
        // in 04 — not computed, to avoid inventing the rule.
        chargeableValue: <span className="text-text-dim">—</span>,
        chargeableUnit: <span className="text-text-dim">—</span>,
        teu: <span className="text-text-dim">{teu ? teu.toFixed(2) : "—"}</span>,
        twentyFt: <span className="text-text-dim">{twentyFt || "—"}</span>,
        fortyFt: <span className="text-text-dim">{fortyFt || "—"}</span>,
        aSale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
        pSale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
        totalIncome: <span className="text-text-dim">{sale.toFixed(2)}</span>,
        aCost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
        pCost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
        totalExpense: <span className="text-text-dim">{cost.toFixed(2)}</span>,
        profit: <span className="text-text-dim">{profit.toFixed(2)}</span>,
        profitRevMargin: <span className="text-text-dim">{sale ? `${((profit / sale) * 100).toFixed(1)}%` : "—"}</span>,
        profitCostMargin: <span className="text-text-dim">{cost ? `${((profit / cost) * 100).toFixed(1)}%` : "—"}</span>,
        shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Shipment Summary based on GL date</h1>
      <FilterPanel showDateRange={false} fields={filterFields} values={{ from, to, branchId, clientOrgId, salesPersonId, department, originId, destinationId, shipmentNo, hblNo, jobNo, mblNo, shipperOrgId, consigneeOrgId, createdById, shipmentStatus, type }} />
      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "jobLocalRef", label: "Job Local Ref" },
          { key: "mode", label: "Mode" },
          { key: "serviceType", label: "Service Type" },
          { key: "jobDate", label: "Job Date" },
          { key: "branch", label: "Branch" },
          { key: "department", label: "Department" },
          { key: "status", label: "Status" },
          { key: "client", label: "Client" },
          { key: "hblNoDate", label: "Hbl No/date" },
          { key: "noOfSubjobs", label: "No.of.subjobs" },
          { key: "mblNo", label: "Mawb/mbl No" },
          { key: "carrierName", label: "Carrier Name" },
          { key: "shipmentServiceType", label: "Shipment Service Type" },
          { key: "modeOfTransportation", label: "Mode Of Transportation" },
          { key: "destination", label: "Destination" },
          { key: "destEta", label: "Dest. ETA" },
          { key: "discharge", label: "Discharge" },
          { key: "dischAta", label: "Disch. ATA" },
          { key: "jobClosedDate", label: "Job Closed Date" },
          { key: "salesperson", label: "Salesperson" },
          { key: "agent", label: "Agent" },
          { key: "load", label: "Load" },
          { key: "loadAtd", label: "Load ATD" },
          { key: "origin", label: "Origin" },
          { key: "consignee", label: "Consignee" },
          { key: "shipperCode", label: "Consignor/shipper Code" },
          { key: "shipper", label: "Shipper" },
          { key: "weight", label: "Weight" },
          { key: "weightUnit", label: "Weight Unit" },
          { key: "volume", label: "Volume" },
          { key: "volumeUnit", label: "Volume Unit" },
          { key: "chargeableValue", label: "Chargeable Value" },
          { key: "chargeableUnit", label: "Chargeable Unit" },
          { key: "teu", label: "20&40 Foot Fcl Container Teu" },
          { key: "twentyFt", label: "20FT Equivalent Unit" },
          { key: "fortyFt", label: "40FT Equivalent Unit" },
          { key: "aSale", label: "A.sale" },
          { key: "pSale", label: "P.sale" },
          { key: "totalIncome", label: "Total Income" },
          { key: "aCost", label: "A.cost" },
          { key: "pCost", label: "P.cost" },
          { key: "totalExpense", label: "Total Expense" },
          { key: "profit", label: "Profit" },
          { key: "profitRevMargin", label: "Profit / Rev Margin %" },
          { key: "profitCostMargin", label: "Profit /cost Margin %" },
          { key: "shipmentNo", label: "Shipment No." },
        ]}
        rows={rows}
        emptyMessage="No shipments match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
