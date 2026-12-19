import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md "All Shipments" (`ALL_BOOKINGS`, page 650,
// "List of Shipments") — 78 confirmed result columns. The vendor list
// repeats "Invoice No" as two separate columns (a confirmed quirk, not
// modeled here as two); Report/edit are per-row action icons, covered by
// the Job No. link. "Type" (Export/Import/Transhipment/Transit/Not
// Applicable) has no dedicated column in this schema — derived from
// department + the existing isTranshipment flag; "Transit" has no backing
// data so that filter option never matches (same documented-gap pattern
// used elsewhere in this clone rather than inventing a column).

const DATE_FIELD_OPTIONS = [
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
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

const TYPE_OPTIONS = ["Export", "Import", "Transhipment", "Transit", "Not Applicable"];

function deriveType(department: Department, isTranshipment: boolean | null): string {
  if (isTranshipment) return "Transhipment";
  if (department.includes("EXPORT")) return "Export";
  if (department.includes("IMPORT")) return "Import";
  return "Not Applicable";
}

export default async function AllShipmentsPage({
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
  const hblNo = param(sp, "hblNo");
  const jobNo = param(sp, "jobNo");
  const mblNo = param(sp, "mblNo");
  const shipperOrgId = param(sp, "shipperOrgId");
  const consigneeOrgId = param(sp, "consigneeOrgId");
  const createdById = param(sp, "createdById");
  const shipmentStatus = param(sp, "shipmentStatus");
  const stage = param(sp, "stage");
  const type = param(sp, "type");

  const dateColumn =
    dateField === "ATD_ETD"
      ? "etd"
      : dateField === "ATA_ETA"
      ? "eta"
      : dateField === "CREATED_DATE"
      ? "createdAt"
      : dateField === "JOB_DATE"
      ? "jobDate"
      : "shipmentDate";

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
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
    ...(shipperOrgId ? { parties: { some: { type: "SHIPPER", orgId: shipperOrgId } } } : {}),
    ...(consigneeOrgId ? { parties: { some: { type: "CONSIGNEE", orgId: consigneeOrgId } } } : {}),
    ...(createdById ? { createdById } : {}),
    ...(shipmentStatus ? { shipmentStatus } : {}),
    ...(type === "Transhipment" ? { isTranshipment: true } : {}),
    ...(type === "Export" ? { department: { in: ["AIR_EXPORT", "LCL_EXPORT", "SEA_EXPORT_FCL"] } } : {}),
    ...(type === "Import" ? { department: { in: ["AIR_IMPORT", "LCL_IMPORT", "SEA_IMPORT_FCL"] } } : {}),
    ...(type === "Not Applicable" ? { department: "TRANSPORTATION" } : {}),
    ...(type === "Transit" ? { id: "__none__" } : {}),
    ...(stage === "ACTIVE" ? { jobNo: null } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      branch: true,
      controllingBranch: true,
      pol: { include: { country: true } },
      pod: true,
      placeOfDelivery: true,
      createdBy: true,
      salesPerson: true,
      carrierOrg: true,
      vessel: true,
      parties: { include: { org: true } },
      charges: true,
      containers: { include: { containerType: true } },
      childShipments: { select: { id: true } },
    },
    orderBy: { [dateColumn]: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "date", name: "from", label: "From Date" },
    { type: "date", name: "to", label: "To Date" },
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
    { type: "text", name: "hblNo", label: "HBL / HAWB No." },
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "mblNo", label: "MBL / MAWB No." },
    { type: "select", name: "shipperOrgId", label: "Shipper", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "consigneeOrgId", label: "Consignee", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "shipmentStatus", label: "Shipment Status", options: SHIPMENT_STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
    { type: "select", name: "type", label: "Type", options: TYPE_OPTIONS.map((t) => ({ value: t, label: t })) },
  ];

  const rows: SearchableRow[] = shipments.map((b) => {
    const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
    const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
    const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
    const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
    const originAgent = b.parties.find((p) => p.type === "ORIGIN_AGENT")?.org.name;
    const deliveryAgent = b.parties.find((p) => p.type === "DELIVERY_AGENT")?.org.name;
    const documentAgent = b.parties.find((p) => p.type === "DOCUMENT_AGENT")?.org.name;
    const transporter = b.parties.find((p) => p.type === "TRANSPORTER")?.org.name;
    const coLoader = b.parties.find((p) => p.type === "CO_LOADER")?.org.name;
    const totalTeu = b.containers.reduce((s, c) => s + Number(c.containerType?.teu ?? 0), 0);
    const no20ft = b.containers.filter((c) => Number(c.containerType?.teu ?? 0) === 1).length;
    const no40ft = b.containers.filter((c) => Number(c.containerType?.teu ?? 0) === 2).length;
    const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";

    return {
      key: b.id,
      search: [b.shipmentNo, b.jobNo, b.hblNo, b.mblNo, b.clientOrg.name, b.shipmentStatus].filter(Boolean).join(" "),
      cells: {
        client: b.clientOrg.name,
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        shipmentNo: (
          <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
            {b.shipmentNo}
          </Link>
        ),
        department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
        shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
        shipmentStatus: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
        jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
        invoiceNo: <span className="text-text-dim">—</span>,
        noOfSubmaster: <span className="text-text-dim">{b.childShipments.length || "—"}</span>,
        salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
        controllingBranch: <span className="text-text-dim">{b.controllingBranch?.name ?? "—"}</span>,
        hblNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
        hblDate: <span className="text-text-dim">{d(b.hblDate)}</span>,
        origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
        etd: <span className="text-text-dim">{d(b.etd)}</span>,
        eta: <span className="text-text-dim">{d(b.eta)}</span>,
        destination: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
        freightTerms: <span className="text-text-dim">{b.freightTerms ?? "—"}</span>,
        pcs: <span className="text-text-dim">{b.plannedPcs ?? "—"}</span>,
        volume: <span className="text-text-dim">{b.volume ? Number(b.volume).toFixed(3) : "—"}</span>,
        grossWeight: <span className="text-text-dim">{b.grossWeight ? Number(b.grossWeight).toFixed(2) : "—"}</span>,
        pSale: <span className="text-text-dim">{sale ? sale.toFixed(2) : "—"}</span>,
        pCost: <span className="text-text-dim">{cost ? cost.toFixed(2) : "—"}</span>,
        pGp: <span className="text-text-dim">{sale || cost ? (sale - cost).toFixed(2) : "—"}</span>,
        shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
        consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
        barcodeValue: <span className="text-text-dim">{b.barcodeScannedValue ?? "—"}</span>,
        barcodeDate: <span className="text-text-dim">{d(b.barcodeScannedDate)}</span>,
        type: <span className="text-text-dim">{deriveType(b.department, b.isTranshipment)}</span>,
        createdOn: <span className="text-text-dim">{b.createdAt.toISOString().slice(0, 10)}</span>,
        customerService: <span className="text-text-dim">{b.customerService ?? "—"}</span>,
        haz: <span className="text-text-dim">{b.haz ? "Yes" : "No"}</span>,
        hazType: <span className="text-text-dim">{b.hazType ?? "—"}</span>,
        carrierBookingNo: <span className="text-text-dim">{b.carrierBookingNo ?? "—"}</span>,
        carrierBookingDate: <span className="text-text-dim">{d(b.carrierBookingDate)}</span>,
        docCutoffDate: <span className="text-text-dim">{d(b.documentationCutoffDate)}</span>,
        aesFilingDate: <span className="text-text-dim">{d(b.aesFilingDate)}</span>,
        firstReceivingDate: <span className="text-text-dim">{d(b.firstReceivingDate)}</span>,
        portCutoffDate: <span className="text-text-dim">{d(b.portCutoffDate)}</span>,
        comments: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
        deliveryAgent: <span className="text-text-dim">{deliveryAgent ?? "—"}</span>,
        documentAgent: <span className="text-text-dim">{documentAgent ?? "—"}</span>,
        carrierName: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
        shipName: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
        docRefNo: <span className="text-text-dim">{b.documentRefNo ?? "—"}</span>,
        inco: <span className="text-text-dim">{b.incoTerm ?? "—"}</span>,
        originAgent: <span className="text-text-dim">{originAgent ?? "—"}</span>,
        doDate: <span className="text-text-dim">{d(b.doDate)}</span>,
        doValidUpto: <span className="text-text-dim">{d(b.doValidUpto)}</span>,
        mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
        jobCloseDate: <span className="text-text-dim">{d(b.jobClosedDate)}</span>,
        lotNo: <span className="text-text-dim">{b.lotNo ?? "—"}</span>,
        roroBrand: <span className="text-text-dim">{b.roroBrand ?? "—"}</span>,
        roroChasisNo: <span className="text-text-dim">{b.roroChasisNo ?? "—"}</span>,
        roroModel: <span className="text-text-dim">{b.roroModel ?? "—"}</span>,
        routed: <span className="text-text-dim">{b.routed ?? "—"}</span>,
        routedBy: <span className="text-text-dim">{b.routedBy ?? "—"}</span>,
        freeTimeCargo: <span className="text-text-dim">{b.freeTimeCargo ?? "—"}</span>,
        deliveredDate: <span className="text-text-dim">{d(b.deliveredDate)}</span>,
        handlingPerson: <span className="text-text-dim">{b.handlingPerson ?? "—"}</span>,
        transporter: <span className="text-text-dim">{transporter ?? "—"}</span>,
        doNo: <span className="text-text-dim">{b.doNo ?? "—"}</span>,
        serviceType: <span className="text-text-dim">{b.serviceType ?? "—"}</span>,
        coLoader: <span className="text-text-dim">{coLoader ?? "—"}</span>,
        terminal: <span className="text-text-dim">{b.terminal ?? "—"}</span>,
        localClient: <span className="text-text-dim">{b.isLocalClient ? "Yes" : "No"}</span>,
        chargeableUnit: <span className="text-text-dim">{b.chargeableUnit ?? "—"}</span>,
        noOfTeu: <span className="text-text-dim">{totalTeu ? totalTeu.toFixed(2) : "—"}</span>,
        no20ft: <span className="text-text-dim">{no20ft || "—"}</span>,
        no40ft: <span className="text-text-dim">{no40ft || "—"}</span>,
        marksNo: <span className="text-text-dim">{b.marksNo ?? "—"}</span>,
        placeOfDelivery: <span className="text-text-dim">{b.placeOfDelivery?.name ?? "—"}</span>,
        isFoc: <span className="text-text-dim">{b.isFoc ? "Yes" : "No"}</span>,
        clientStatus: <span className="text-text-dim">{b.clientStatus ?? "—"}</span>,
        polCountry: <span className="text-text-dim">{b.pol?.country.name ?? "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Shipments</h1>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{
          dateField,
          from,
          to,
          branchId,
          clientOrgId,
          salesPersonId,
          department,
          polId,
          podId,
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

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "client", label: "Client" },
            { key: "branch", label: "Branch" },
            { key: "shipmentNo", label: "Shipment No." },
            { key: "department", label: "Department" },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "shipmentStatus", label: "Shipment Status" },
            { key: "jobNo", label: "Job No." },
            { key: "invoiceNo", label: "Invoice No" },
            { key: "noOfSubmaster", label: "No. of Submaster" },
            { key: "salesPerson", label: "Sales Person" },
            { key: "controllingBranch", label: "Controlling Branch" },
            { key: "hblNo", label: "B/L / HAWB No." },
            { key: "hblDate", label: "B/L / HAWB Date" },
            { key: "origin", label: "Origin" },
            { key: "etd", label: "ETD" },
            { key: "eta", label: "ETA" },
            { key: "destination", label: "Destination" },
            { key: "freightTerms", label: "Freight Terms" },
            { key: "pcs", label: "No. of pcs" },
            { key: "volume", label: "Volume" },
            { key: "grossWeight", label: "Gross Weight" },
            { key: "pSale", label: "P.Sale" },
            { key: "pCost", label: "P.Cost" },
            { key: "pGp", label: "P.GP" },
            { key: "shipper", label: "Shipper" },
            { key: "consignee", label: "Consignee" },
            { key: "barcodeValue", label: "Barcode Scanned Value" },
            { key: "barcodeDate", label: "Barcode Scanned Date" },
            { key: "type", label: "Type" },
            { key: "createdOn", label: "Created On" },
            { key: "customerService", label: "Customer Service" },
            { key: "haz", label: "HAZ" },
            { key: "hazType", label: "HAZ Type" },
            { key: "carrierBookingNo", label: "Carrier Booking No." },
            { key: "carrierBookingDate", label: "Carrier Booking Date" },
            { key: "docCutoffDate", label: "Documentation Cutoff Date" },
            { key: "aesFilingDate", label: "AES Filing Date" },
            { key: "firstReceivingDate", label: "First Receiving Date" },
            { key: "portCutoffDate", label: "Port Cutoff Date" },
            { key: "comments", label: "Comments" },
            { key: "deliveryAgent", label: "Delivery Agent" },
            { key: "documentAgent", label: "Document Agent" },
            { key: "carrierName", label: "Carrier Name" },
            { key: "shipName", label: "Ship Name" },
            { key: "docRefNo", label: "Doc Ref No." },
            { key: "inco", label: "Inco" },
            { key: "originAgent", label: "Origin Agent" },
            { key: "doDate", label: "DO Date" },
            { key: "doValidUpto", label: "DO Valid Upto" },
            { key: "mblNo", label: "MBL / MAWB No." },
            { key: "jobCloseDate", label: "Job Close Date" },
            { key: "lotNo", label: "Lot No." },
            { key: "roroBrand", label: "RORO Brand" },
            { key: "roroChasisNo", label: "RORO Chasis No." },
            { key: "roroModel", label: "RORO Model" },
            { key: "routed", label: "Routed" },
            { key: "routedBy", label: "Routed By" },
            { key: "freeTimeCargo", label: "Free Time Cargo" },
            { key: "deliveredDate", label: "Delivered Date" },
            { key: "handlingPerson", label: "Handling Person" },
            { key: "transporter", label: "Transporter" },
            { key: "doNo", label: "DO No." },
            { key: "serviceType", label: "Service Type" },
            { key: "coLoader", label: "Co-Loader" },
            { key: "terminal", label: "Terminal" },
            { key: "localClient", label: "Local Customer" },
            { key: "chargeableUnit", label: "Chargeable Unit" },
            { key: "noOfTeu", label: "No. of TEU" },
            { key: "no20ft", label: "No of 20FT" },
            { key: "no40ft", label: "No of 40FT" },
            { key: "marksNo", label: "Marks & No." },
            { key: "placeOfDelivery", label: "Place of Delivery" },
            { key: "isFoc", label: "Is FOC" },
            { key: "clientStatus", label: "Client Status" },
            { key: "polCountry", label: "POL Country" },
          ]}
          rows={rows}
          emptyMessage="No shipments match this filter — try widening the date range."
          searchPlaceholder="Refine within these results…"
        />
      </div>
    </div>
  );
}
