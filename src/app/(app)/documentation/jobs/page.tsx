import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, OperationalStatus, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md M8 "All Jobs-MIS" (page ALL_JOBS) — the
// same reference screen as this page, reached from both the Documentation
// and Management menus (03-reference-menu-walkthrough.md: "same screen as
// Documentation's All Jobs"). Management links here instead of duplicating
// the list — see src/app/(app)/management/page.tsx.
//
// Three confirmed columns are intentionally not rendered as data columns:
// "Link" and "Report" are per-row action icons in the reference app (the
// Job No. link below already covers navigation); "Shipment List" is an
// unconfirmed drill-down control, not a data field (04 doesn't say what it
// opens). Nothing else from the confirmed 60+ column list is omitted.

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
  { value: "BL_DATE", label: "B/L Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

// Full confirmed list (04 M8). Values map 1:1 to the OperationalStatus enum.
const OPERATIONAL_STATUS_OPTIONS: OperationalStatus[] = [
  "OPENED",
  "VALIDATED",
  "ACTIVITY_COMPLETED",
  "CLOSED",
  "RE_OPENED",
  "EXIT",
  "MOFAIC",
  "CUSTOMS",
  "ON_RAIL",
  "DISCHARGED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "PICK_UP",
  "VAT_INSPECTION",
  "REFUND_OF_DEPOSIT",
  "NON_REMITTANCE_CLAIM",
  "ON_HAND",
  "BOOKING_CREATED",
  "BOOKING_CONFIRMED",
  "SHIPMENT_GATE_OUT",
  "CARGO_LOADED",
  "CUSTOMS_UNDER_PROCESS",
  "CUSTOMS_COMPLETED",
  "SHIPMENT_GATE_IN",
  "SHIPMENT_LOAD_LISTED",
  "SHIPMENT_ONBOARD",
  "VSL_FLGHT_DEPARTED",
  "VSL_FLGHT_ARRIVED",
  "INITIATED",
  "DO_REQUESTED",
  "DO_RECEIVED",
  "DECLARATION_UNDER_PROCESS",
  "UNDER_INSPECTION",
  "CUSTOM_CLEARED",
  "DELIVERY_SCHEDULED",
  "MOFAIC_PENDING",
  "JOB_COMPLETED",
  "ESCALATED_TO_ACCOUNTS",
  "DOCS_PENDING",
  "SHIPMENT_PICKED_UP",
  "SHIPMENT_IN_TRANSIT",
  "ON_DUTY_PAYMENT",
  "BAYAN_BOOKED",
  "NOT_DISCHARGED",
  "ON_INSPECTION",
  "ON_SEALBACK",
  "WAITING_FOR_DISCHARGE",
  "VESSEL_SAILED",
  "ON_DEMURRAGE",
];

export default async function AllJobsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const from = param(sp, "from");
  const to = param(sp, "to");
  const branchId = param(sp, "branchId");
  const department = param(sp, "department");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");
  const createdById = param(sp, "createdById");
  const clientOrgId = param(sp, "clientOrgId");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const salesPersonId = param(sp, "salesPersonId");
  const mblNo = param(sp, "mblNo");
  const hblNo = param(sp, "hblNo");
  // TODO(04 M8): Job Status options aren't enumerated in 04 (just "dropdown");
  // free-text contains-match in place of invented options.
  const jobStatus = param(sp, "jobStatus");
  const operationalStatus = param(sp, "operationalStatus");
  const containerNo = param(sp, "containerNo");

  const dateColumn =
    dateField === "ATD_ETD"
      ? "etd"
      : dateField === "ATA_ETA"
      ? "eta"
      : dateField === "CREATED_DATE"
      ? "createdAt"
      : dateField === "BL_DATE"
      ? "hblDate"
      : dateField === "SHIPMENT_DATE"
      ? "shipmentDate"
      : "jobDate";

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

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
    jobNo: { not: null },
    [dateColumn]: { gte: from ? new Date(from) : todayStart, lte: to ? new Date(`${to}T23:59:59.999`) : today },
    ...(branchId ? { branchId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(createdById ? { createdById } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(jobStatus ? { jobStatus: { contains: jobStatus, mode: "insensitive" } } : {}),
    ...(operationalStatus ? { operationalStatus: operationalStatus as OperationalStatus } : {}),
    ...(containerNo ? { containers: { some: { containerNo: { contains: containerNo, mode: "insensitive" } } } } : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      branch: true,
      pol: { include: { country: true } },
      pod: true,
      por: true,
      pof: true,
      createdBy: true,
      salesPerson: true,
      pricingCoordinator: true,
      carrierAgentOrg: true,
      vessel: true,
      voyage: true,
      quotations: { orderBy: { createdAt: "asc" }, take: 1 },
      containers: { include: { containerType: true } },
      parties: { include: { org: true } },
      charges: { include: { saleVoucher: true } },
      childShipments: { select: { id: true } },
    },
    orderBy: { [dateColumn]: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map(
        (d) => ({ value: d, label: d.replaceAll("_", " ") })
      ),
    },
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    // TODO(04 M8): Created User is a multi-select in the reference app;
    // single-select here.
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "text", name: "mblNo", label: "MBL / MAWB No." },
    { type: "text", name: "hblNo", label: "HBL / HAWB No." },
    { type: "text", name: "jobStatus", label: "Job Status" },
    { type: "select", name: "operationalStatus", label: "Operational Status", options: OPERATIONAL_STATUS_OPTIONS.map((s) => ({ value: s, label: s.replaceAll("_", " ") })) },
    { type: "text", name: "containerNo", label: "Container No." },
  ];

  const rows: SearchableRow[] = jobs.map((j) => {
    const totalPcs = j.containers.reduce((sum, c) => sum + (c.pcs ?? 0), 0);
    const totalVolume = j.containers.reduce((sum, c) => sum + Number(c.volume ?? 0), 0);
    const totalGrossWeight = j.containers.reduce((sum, c) => sum + Number(c.grossWeight ?? 0), 0);
    const totalTeu = j.containers.reduce((sum, c) => sum + Number(c.containerType?.teu ?? 0), 0);
    const shipper = j.parties.find((p) => p.type === "SHIPPER")?.org.name;
    const consignee = j.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
    // TODO(04 M8): "Delivery Agent" has no matching PartyType in this schema
    // (CLIENT/SHIPPER/CONSIGNEE/NOTIFY1/NOTIFY2/AGENT/CHA/TRANSPORTER/
    // CARRIER/OTHER) — not confirmed which one it maps to, so left blank.
    const invoiceNo = j.charges.find((c) => c.saleVoucher)?.saleVoucher?.voucherNo;
    const quoteNo = j.quotations[0]?.quoteNo;

    return {
      key: j.id,
      search: [j.jobNo, j.shipmentNo, j.mblNo, j.hblNo, j.clientOrg.name, j.jobStatus, j.operationalStatus].filter(Boolean).join(" "),
      cells: {
        jobNo: (
          <Link href={`/bookings/${j.id}`} className="text-accent hover:underline">
            {j.jobNo}
          </Link>
        ),
        branch: <span className="text-text-dim">{j.branch.name}</span>,
        department: <span className="text-text-dim">{j.department.replaceAll("_", " ")}</span>,
        jobDate: <span className="text-text-dim">{j.jobDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        shipmentNo: <span className="text-text-dim">{j.shipmentNo ?? "—"}</span>,
        jobStatus: <span className="text-text-dim">{j.jobStatus ?? "—"}</span>,
        noOfSubjob: <span className="text-text-dim">{j.childShipments.length}</span>,
        mblNo: <span className="text-text-dim">{j.mblNo ?? "—"}</span>,
        hblNo: <span className="text-text-dim">{j.hblNo ?? "—"}</span>,
        client: j.clientOrg.name,
        salesPerson: <span className="text-text-dim">{j.salesPerson?.displayName ?? "—"}</span>,
        vesselName: <span className="text-text-dim">{j.vessel?.name ?? "—"}</span>,
        vesselNo: <span className="text-text-dim">{j.voyage?.voyageNo ?? "—"}</span>,
        por: <span className="text-text-dim">{j.por?.code ?? "—"}</span>,
        pol: <span className="text-text-dim">{j.pol?.code ?? "—"}</span>,
        pod: <span className="text-text-dim">{j.pod?.code ?? "—"}</span>,
        pof: <span className="text-text-dim">{j.pof?.code ?? "—"}</span>,
        etd: <span className="text-text-dim">{j.etd?.toISOString().slice(0, 10) ?? "—"}</span>,
        eta: <span className="text-text-dim">{j.eta?.toISOString().slice(0, 10) ?? "—"}</span>,
        totalPcs: <span className="text-text-dim">{totalPcs || "—"}</span>,
        totalVolume: <span className="text-text-dim">{totalVolume || "—"}</span>,
        grossWeight: <span className="text-text-dim">{totalGrossWeight || "—"}</span>,
        remarks: <span className="text-text-dim">{j.remarks ?? "—"}</span>,
        createdUser: <span className="text-text-dim">{j.createdBy?.displayName ?? "—"}</span>,
        createdOn: <span className="text-text-dim">{j.createdAt.toISOString().slice(0, 10)}</span>,
        customerService: <span className="text-text-dim">{j.customerService ?? "—"}</span>,
        freightTerms: <span className="text-text-dim">{j.freightTerms ?? "—"}</span>,
        carrierBookingNo: <span className="text-text-dim">{j.carrierBookingNo ?? "—"}</span>,
        carrierBookingDate: <span className="text-text-dim">{j.carrierBookingDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        documentationCutoffDate: <span className="text-text-dim">{j.documentationCutoffDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        aesFilingDate: <span className="text-text-dim">{j.aesFilingDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        firstReceivingDate: <span className="text-text-dim">{j.firstReceivingDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        portCutoffDate: <span className="text-text-dim">{j.portCutoffDate?.toISOString().slice(0, 10) ?? "—"}</span>,
        documentRefNo: <span className="text-text-dim">{j.documentRefNo ?? "—"}</span>,
        quoteNo: <span className="text-text-dim">{quoteNo ?? "—"}</span>,
        inco: <span className="text-text-dim">{j.incoTerm ?? "—"}</span>,
        operationalStatus: <span className="text-text-dim">{j.operationalStatus?.replaceAll("_", " ") ?? "—"}</span>,
        routed: <span className="text-text-dim">{j.routed ?? "—"}</span>,
        routedBy: <span className="text-text-dim">{j.routedBy ?? "—"}</span>,
        carrierAgent: <span className="text-text-dim">{j.carrierAgentOrg?.name ?? "—"}</span>,
        declarationNo: <span className="text-text-dim">{j.declarationNo ?? "—"}</span>,
        noOfTeu: <span className="text-text-dim">{totalTeu || "—"}</span>,
        internalRemarks: <span className="text-text-dim">{j.internalRemarks ?? "—"}</span>,
        invoiceNo: <span className="text-text-dim">{invoiceNo ?? "—"}</span>,
        pricingCoordinator: <span className="text-text-dim">{j.pricingCoordinator?.displayName ?? "—"}</span>,
        operation: <span className="text-text-dim">{j.operation ?? "—"}</span>,
        enquiryNo: <span className="text-text-dim">{j.enquiryNo}</span>,
        consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
        shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
        deliveryAgent: <span className="text-text-dim">—</span>,
        clientStatus: <span className="text-text-dim">{j.clientStatus ?? "—"}</span>,
        jobCloseRemark: <span className="text-text-dim">{j.jobCloseRemark ?? "—"}</span>,
        polCountry: <span className="text-text-dim">{j.pol?.country.name ?? "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Jobs</h1>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{
          dateField,
          from,
          to,
          branchId,
          department,
          jobNo,
          shipmentNo,
          createdById,
          clientOrgId,
          polId,
          podId,
          salesPersonId,
          mblNo,
          hblNo,
          jobStatus,
          operationalStatus,
          containerNo,
        }}
      />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No." },
          { key: "branch", label: "Branch" },
          { key: "department", label: "Department" },
          { key: "jobDate", label: "Job Date" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "jobStatus", label: "Job Status" },
          { key: "noOfSubjob", label: "No of Subjob" },
          { key: "mblNo", label: "MBL No." },
          { key: "hblNo", label: "BL No." },
          { key: "client", label: "Client" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "vesselName", label: "Vessel/Flight Name" },
          { key: "vesselNo", label: "Vessel/Flight No." },
          { key: "por", label: "POR" },
          { key: "pol", label: "POL" },
          { key: "pod", label: "POD" },
          { key: "pof", label: "POF" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "totalPcs", label: "Total Pcs" },
          { key: "totalVolume", label: "Total Volume" },
          { key: "grossWeight", label: "Gross Weight" },
          { key: "remarks", label: "Remarks" },
          { key: "createdUser", label: "Created User" },
          { key: "createdOn", label: "Created On" },
          { key: "customerService", label: "Customer service" },
          { key: "freightTerms", label: "Freight Terms" },
          { key: "carrierBookingNo", label: "Carrier Booking No." },
          { key: "carrierBookingDate", label: "Carrier Booking Date" },
          { key: "documentationCutoffDate", label: "Documentation Cutoff Date" },
          { key: "aesFilingDate", label: "AES Filing Date" },
          { key: "firstReceivingDate", label: "First Receiving Date" },
          { key: "portCutoffDate", label: "Port Cutoff Date" },
          { key: "documentRefNo", label: "Document Ref No" },
          { key: "quoteNo", label: "Quote No" },
          { key: "inco", label: "INCO" },
          { key: "operationalStatus", label: "Operational Status" },
          { key: "routed", label: "Routed" },
          { key: "routedBy", label: "Routed By" },
          { key: "carrierAgent", label: "Carrier Agent" },
          { key: "declarationNo", label: "Declaration No" },
          { key: "noOfTeu", label: "No.of.TEU" },
          { key: "internalRemarks", label: "Internal Remarks" },
          { key: "invoiceNo", label: "Invoice No." },
          { key: "pricingCoordinator", label: "Pricing Coordinator" },
          { key: "operation", label: "Operation" },
          { key: "enquiryNo", label: "Enquiry No" },
          { key: "consignee", label: "Consignee" },
          { key: "shipper", label: "Shipper" },
          { key: "deliveryAgent", label: "Delivery Agent" },
          { key: "clientStatus", label: "Client Status" },
          { key: "jobCloseRemark", label: "Job Close Remark" },
          { key: "polCountry", label: "POL Country" },
        ]}
        rows={rows}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
