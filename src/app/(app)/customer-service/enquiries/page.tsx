import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, EnquiryStatus, Prisma } from "@/generated/prisma/client";
import { EnquiryWizardModal } from "@/components/bookings/EnquiryWizardModal";
import { createEnquiryWizard } from "../../bookings/actions";

// Live-verified against fresacloud.com's Enquiry Sheet (2026-12-07) —
// supersedes the earlier narrower pass. Date Range is a field selector
// (which date column), not a Today/This-Week preset.
const DATE_FIELD_OPTIONS = [
  // TODO: no distinct "confirmed date" column exists on Booking (no
  // timestamp is recorded for when status became CONFIRMED) — mapped to
  // updatedAt as the closest proxy, not a guess at a new column.
  { value: "CONFIRMED_DATE", label: "Confirmed Date" },
  { value: "CREATED_DATE", label: "Created Date" },
  { value: "ENQUIRY_DATE", label: "Enquiry Date" },
  { value: "JOB_DATE", label: "Job Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

// Live-verified Enquiry Status filter options — these are preset filter
// conditions, not raw enum values (the real Status column shows discrete
// states like FLOATED/QUOTED/PENDING etc., confirmed separately on
// EnquiryStatus). "Booking/Job/Quote not created" map to existing
// nullability/relation checks already in the schema, not new fields.
const STATUS_PRESETS = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "BUDGETARY", label: "Budgetary" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "BOOKING_NOT_CREATED", label: "Booking not created" },
  { value: "JOB_NOT_CREATED", label: "Job not created" },
  { value: "QUOTE_NOT_CREATED", label: "Quote not created" },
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

export default async function EnquiriesListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "ENQUIRY_DATE";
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

  const dateColumn =
    dateField === "CONFIRMED_DATE"
      ? "updatedAt"
      : dateField === "CREATED_DATE"
      ? "createdAt"
      : dateField === "JOB_DATE"
      ? "jobDate"
      : dateField === "SHIPMENT_DATE"
      ? "shipmentDate"
      : "enquiryDate";

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const [branches, clients, shippers, consignees, airlines, carriers, locations, users, containerTypes, vessels, voyages, chargeMasters, currencies] =
    await Promise.all([
      prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
      prisma.organization.findMany({
        where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
        include: { addresses: true },
        orderBy: { name: "asc" },
      }),
      prisma.organization.findMany({
        where: { companyId: session.companyId, categories: { some: { category: "SHIPPER" } } },
        orderBy: { name: "asc" },
      }),
      prisma.organization.findMany({
        where: { companyId: session.companyId, categories: { some: { category: "CONSIGNEE" } } },
        orderBy: { name: "asc" },
      }),
      prisma.organization.findMany({
        where: { companyId: session.companyId, categories: { some: { category: "AIRLINE" } } },
        orderBy: { name: "asc" },
      }),
      prisma.organization.findMany({
        where: { companyId: session.companyId, categories: { some: { category: "CARRIER" } } },
        orderBy: { name: "asc" },
      }),
      prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
      prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
      prisma.containerType.findMany({ orderBy: { isoCode: "asc" } }),
      prisma.vessel.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
      prisma.voyage.findMany({ include: { vessel: true }, orderBy: { voyageNo: "asc" } }),
      prisma.chargeMaster.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
      prisma.currency.findMany({ orderBy: { code: "asc" } }),
    ]);

  const organizationAddresses: Record<string, { value: string; label: string }[]> = {};
  for (const org of clients) {
    organizationAddresses[org.id] = org.addresses.map((a) => ({
      value: a.id,
      label: [a.type, a.line1].filter(Boolean).join(" / ") || a.type,
    }));
  }

  const statusCondition: Prisma.BookingWhereInput =
    status === "BOOKING_NOT_CREATED"
      ? { shipmentNo: null }
      : status === "JOB_NOT_CREATED"
      ? { jobNo: null }
      : status === "QUOTE_NOT_CREATED"
      ? { quotations: { none: {} } }
      : status
      ? { enquiryStatus: status as EnquiryStatus }
      : {};

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    [dateColumn]: { gte: from ? new Date(from) : todayStart, lte: to ? new Date(`${to}T23:59:59.999`) : todayEnd },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(enquiryNo ? { enquiryNo: { contains: enquiryNo, mode: "insensitive" } } : {}),
    ...(createdById ? { createdById } : {}),
    ...statusCondition,
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: { include: { country: true } },
      branch: true,
      pol: { include: { country: true } },
      pod: true,
      pof: { include: { country: true } },
      placeOfDelivery: true,
      createdBy: true,
      salesPerson: true,
      salesCoordinator: true,
      pricingCoordinator: true,
      eBookingUser: true,
      carrierAgentOrg: true,
      commodity: true,
      parties: { include: { org: true } },
      containers: { include: { containerType: true } },
      charges: true,
      quotations: { orderBy: { createdAt: "asc" }, take: 1 },
    },
    orderBy: { [dateColumn]: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "date", name: "from", label: "From Date" },
    { type: "date", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "department", label: "Department", options: DEPARTMENT_OPTIONS.map((d) => ({ value: d, label: d.replaceAll("_", " ") })) },
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "enquiryNo", label: "Enquiry No" },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "status", label: "Enquiry Status", options: STATUS_PRESETS },
  ];

  const rows: SearchableRow[] = bookings.map((b) => {
    const weight = b.containers.reduce((sum, c) => sum + Number(c.grossWeight ?? 0), 0);
    const volume = b.containers.reduce((sum, c) => sum + Number(c.volume ?? 0), 0);
    const teu = b.containers.reduce((sum, c) => sum + Number(c.containerType?.teu ?? 0), 0);
    const pcs = b.containers.reduce((sum, c) => sum + (c.pcs ?? 0), 0);
    const sale = b.charges.reduce((sum, c) => sum + Number(c.qty) * Number(c.saleRate), 0);
    const cost = b.charges.reduce((sum, c) => sum + Number(c.qty) * Number(c.costRate), 0);
    const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
    const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
    const quote = b.quotations[0];

    return {
      key: b.id,
      search: [b.enquiryNo, b.clientOrg.name, b.department, b.enquiryStatus, b.shipmentNo, b.jobNo].filter(Boolean).join(" "),
      cells: {
        client: b.clientOrg.name,
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        enquiryNo: (
          <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
            {b.enquiryNo}
          </Link>
        ),
        enquiryDate: <span className="text-text-dim">{b.enquiryDate.toISOString().slice(0, 10)}</span>,
        status: <span className="text-text-dim">{b.enquiryStatus}</span>,
        quoteNo: <span className="text-text-dim">{quote ? `${quote.quoteNo} / ${quote.status}` : "—"}</span>,
        shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
        jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
        // "Country" is a single column distinct from POL/POF Country below —
        // read here as the client's own country (best fit given no other
        // country-bearing field exists at the enquiry header level).
        country: <span className="text-text-dim">{b.clientOrg.country?.name ?? "—"}</span>,
        department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
        salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
        salesCoordinator: <span className="text-text-dim">{b.salesCoordinator?.displayName ?? "—"}</span>,
        pricingCoordinator: <span className="text-text-dim">{b.pricingCoordinator?.displayName ?? "—"}</span>,
        origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
        destination: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
        placeOfDelivery: <span className="text-text-dim">{b.placeOfDelivery?.name ?? "—"}</span>,
        shipperName: <span className="text-text-dim">{shipper ?? "—"}</span>,
        consigneeName: <span className="text-text-dim">{consignee ?? "—"}</span>,
        carrierAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
        commodity: <span className="text-text-dim">{b.commodity?.description ?? "—"}</span>,
        networkName: <span className="text-text-dim">{b.clientOrg.network ?? "—"}</span>,
        weight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
        volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
        teu: <span className="text-text-dim">{teu ? teu.toFixed(2) : "—"}</span>,
        grossProfit: <span className="text-text-dim">{(sale - cost).toFixed(2)}</span>,
        internalNotes: <span className="text-text-dim">{b.internalRemarks ?? "—"}</span>,
        createdOn: <span className="text-text-dim">{b.createdAt.toISOString().slice(0, 10)}</span>,
        createdBy: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
        updatedOn: <span className="text-text-dim">{b.updatedAt.toISOString().slice(0, 10)}</span>,
        eBookingUser: <span className="text-text-dim">{b.eBookingUser?.displayName ?? "—"}</span>,
        incoTerm: <span className="text-text-dim">{b.incoTerm ?? "—"}</span>,
        pcs: <span className="text-text-dim">{pcs || "—"}</span>,
        pofCountry: <span className="text-text-dim">{b.pof?.country?.name ?? "—"}</span>,
        polCountry: <span className="text-text-dim">{b.pol?.country?.name ?? "—"}</span>,
      },
    };
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Enquiry Sheet</h1>
        <EnquiryWizardModal
          action={createEnquiryWizard}
          branches={branches.map((b) => ({ value: b.id, label: b.name }))}
          clientOrgs={clients.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
          shipperOrgs={shippers.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
          consigneeOrgs={consignees.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
          airlineOrgs={airlines.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
          carrierOrgs={carriers.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
          organizationAddresses={organizationAddresses}
          locations={locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` }))}
          users={users.map((u) => ({ value: u.id, label: u.displayName }))}
          containerTypes={containerTypes.map((c) => ({ value: c.id, label: `${c.isoCode} — ${c.name}` }))}
          vessels={vessels.map((v) => ({ value: v.id, label: v.name }))}
          voyages={voyages.map((v) => ({ value: v.id, label: `${v.vessel.name} / ${v.voyageNo}` }))}
          chargeMasters={chargeMasters.map((c) => ({ value: c.id, label: c.name }))}
          currencies={currencies.map((c) => ({ value: c.id, label: c.code }))}
        />
      </div>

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
          enquiryNo,
          createdById,
          status,
        }}
      />

      <SearchableTable
        columns={[
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "enquiryNo", label: "Enquiry No." },
          { key: "enquiryDate", label: "Enquiry Date" },
          { key: "status", label: "Status" },
          { key: "quoteNo", label: "Quote No. / Status" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "jobNo", label: "Job No." },
          { key: "country", label: "Country" },
          { key: "department", label: "Department" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "salesCoordinator", label: "Sales Coordinator" },
          { key: "pricingCoordinator", label: "Pricing Coordinator" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
          { key: "placeOfDelivery", label: "Place of Delivery" },
          { key: "shipperName", label: "Shipper Name" },
          { key: "consigneeName", label: "Consignee Name" },
          { key: "carrierAgent", label: "Carrier Agent" },
          { key: "commodity", label: "Commodity" },
          { key: "networkName", label: "Network Name" },
          { key: "weight", label: "Weight" },
          { key: "volume", label: "Volume" },
          { key: "teu", label: "No. of TEU" },
          { key: "grossProfit", label: "Gross Profit" },
          { key: "internalNotes", label: "Internal Notes" },
          { key: "createdOn", label: "Created On" },
          { key: "createdBy", label: "Created By" },
          { key: "updatedOn", label: "Updated On" },
          { key: "eBookingUser", label: "eBooking User" },
          { key: "incoTerm", label: "INCO Term" },
          { key: "pcs", label: "No. of Pcs" },
          { key: "pofCountry", label: "POF Country" },
          { key: "polCountry", label: "POL Country" },
        ]}
        rows={rows}
        emptyMessage="No enquiries match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
