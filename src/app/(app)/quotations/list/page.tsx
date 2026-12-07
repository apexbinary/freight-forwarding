import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma, QuotationStatus } from "@/generated/prisma/client";

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

function fmt(n: number) {
  return n ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—";
}

export default async function QuotationsListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const department = param(sp, "department");
  const status = param(sp, "status");
  const docNo = param(sp, "docNo");
  const salesPersonId = param(sp, "salesPersonId");
  const createdById = param(sp, "createdById");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const incoTerm = param(sp, "incoTerm");
  const carrierOrgId = param(sp, "carrierOrgId");
  const containerTypeId = param(sp, "containerTypeId");

  const [branches, clients, users, locations, carriers, containerTypes] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CARRIER" } } },
      orderBy: { name: "asc" },
    }),
    prisma.containerType.findMany({ orderBy: { isoCode: "asc" } }),
  ]);

  const bookingFilter: Prisma.BookingWhereInput = {
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(incoTerm ? { incoTerm: { contains: incoTerm, mode: "insensitive" } } : {}),
    ...(carrierOrgId ? { carrierOrgId } : {}),
    ...(containerTypeId ? { containers: { some: { containerTypeId } } } : {}),
  };

  const and: Prisma.QuotationWhereInput[] = [
    { companyId: session.companyId },
    { quoteDate: { gte: from, lte: to } },
  ];
  if (status) and.push({ status: status as QuotationStatus });
  if (createdById) and.push({ createdById });
  if (Object.keys(bookingFilter).length > 0) and.push({ booking: bookingFilter });
  if (docNo) {
    and.push({
      OR: [
        { quoteNo: { contains: docNo, mode: "insensitive" } },
        { booking: { enquiryNo: { contains: docNo, mode: "insensitive" } } },
      ],
    });
  }

  const quotations = await prisma.quotation.findMany({
    where: { AND: and },
    include: {
      createdBy: true,
      booking: {
        include: {
          clientOrg: true,
          branch: true,
          pol: { include: { country: true } },
          pod: true,
          placeOfDelivery: true,
          vessel: true,
          voyage: true,
          salesPerson: true,
          carrierOrg: true,
          parties: { include: { org: true } },
          containers: true,
          charges: true,
        },
      },
    },
    orderBy: { quoteDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: [
        "AIR_EXPORT",
        "AIR_IMPORT",
        "LCL_EXPORT",
        "LCL_IMPORT",
        "SEA_EXPORT_FCL",
        "SEA_IMPORT_FCL",
        "TRANSPORTATION",
      ].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    { type: "select", name: "status", label: "Quote Status", options: ["CREATED", "CONFIRMED"].map((s) => ({ value: s, label: s })) },
    { type: "text", name: "docNo", label: "Quote No", placeholder: "Quote No / Enquiry No" },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "incoTerm", label: "INCO Terms" },
    { type: "select", name: "carrierOrgId", label: "Carrier", options: carriers.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "containerTypeId", label: "Container Type", options: containerTypes.map((t) => ({ value: t.id, label: t.isoCode ?? t.id })) },
  ];

  const rows: SearchableRow[] = quotations.map((q) => {
    const b = q.booking;
    const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
    const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
    const originAgent = b.parties.find((p) => p.type === "ORIGIN_AGENT")?.org.name;
    const destinationAgent = b.parties.find((p) => p.type === "DESTINATION_AGENT")?.org.name;
    const pcs = sum(b.containers.map((c) => c.pcs));
    const weight = sum(b.containers.map((c) => c.grossWeight));
    const volume = sum(b.containers.map((c) => c.volume));
    const sale = sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
    const cost = sum(b.charges.map((c) => Number(c.qty) * Number(c.costRate)));
    const gp = sale - cost;
    const gpPct = sale ? (gp / sale) * 100 : null;

    return {
      key: q.id,
      search: [q.quoteNo, b.clientOrg.name, b.enquiryNo, q.status, b.jobNo, b.shipmentNo].filter(Boolean).join(" "),
      cells: {
        link: (
          <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
            Edit
          </Link>
        ),
        client: b.clientOrg.name,
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        quoteNo: q.quoteNo,
        date: <span className="text-text-dim">{q.quoteDate.toLocaleDateString()}</span>,
        status: <span className="text-text-dim">{q.status}</span>,
        latestComment: <span className="text-text-dim">{q.latestComment ?? "—"}</span>,
        report: (
          <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
            Report
          </Link>
        ),
        department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
        origin: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
        destination: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
        validFrom: <span className="text-text-dim">{q.validFrom ? q.validFrom.toLocaleDateString() : "—"}</span>,
        validTo: <span className="text-text-dim">{q.validTo ? q.validTo.toLocaleDateString() : "—"}</span>,
        createdUser: <span className="text-text-dim">{q.createdBy?.displayName ?? "—"}</span>,
        salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
        incoTerm: <span className="text-text-dim">{b.incoTerm ?? "—"}</span>,
        carrier: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
        remarks: <span className="text-text-dim">{q.remarks ?? "—"}</span>,
        shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
        jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
        pcs: <span className="text-text-dim">{fmt(pcs)}</span>,
        weight: <span className="text-text-dim">{fmt(weight)}</span>,
        volume: <span className="text-text-dim">{fmt(volume)}</span>,
        sale: <span className="text-text-dim">{fmt(sale)}</span>,
        cost: <span className="text-text-dim">{fmt(cost)}</span>,
        gp: <span className="text-text-dim">{fmt(gp)}</span>,
        gpPct: <span className="text-text-dim">{gpPct !== null ? `${gpPct.toFixed(1)}%` : "—"}</span>,
        shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
        consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
        shipmentStatus: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
        etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
        eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
        originAgent: <span className="text-text-dim">{originAgent ?? "—"}</span>,
        destinationAgent: <span className="text-text-dim">{destinationAgent ?? "—"}</span>,
        enquiryNo: <span className="text-text-dim">{b.enquiryNo}</span>,
        vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
        voyage: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
        placeOfDelivery: <span className="text-text-dim">{b.placeOfDelivery?.name ?? "—"}</span>,
        polCountry: <span className="text-text-dim">{b.pol?.country.name ?? "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Quotations</h1>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          branchId,
          clientOrgId,
          department,
          status,
          docNo,
          salesPersonId,
          createdById,
          polId,
          podId,
          incoTerm,
          carrierOrgId,
          containerTypeId,
        }}
      />

      <SearchableTable
        columns={[
          { key: "link", label: "" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "quoteNo", label: "Quote No" },
          { key: "date", label: "Date" },
          { key: "status", label: "Status" },
          { key: "latestComment", label: "Latest Comments" },
          { key: "report", label: "Report" },
          { key: "department", label: "Department" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
          { key: "validFrom", label: "Valid From" },
          { key: "validTo", label: "Valid To" },
          { key: "createdUser", label: "Created User Name" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "incoTerm", label: "INCO Term" },
          { key: "carrier", label: "Carrier" },
          { key: "remarks", label: "Remarks" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "jobNo", label: "Job No" },
          { key: "pcs", label: "No.of Pcs", align: "right" },
          { key: "weight", label: "G.Weight", align: "right" },
          { key: "volume", label: "Volume", align: "right" },
          { key: "sale", label: "P.Sale", align: "right" },
          { key: "cost", label: "P.Cost", align: "right" },
          { key: "gp", label: "GP", align: "right" },
          { key: "gpPct", label: "GP%", align: "right" },
          { key: "shipper", label: "Shipper Name" },
          { key: "consignee", label: "Consignee Name" },
          { key: "shipmentStatus", label: "Shipment Status" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "originAgent", label: "Origin Agent" },
          { key: "destinationAgent", label: "Destination Agent" },
          { key: "enquiryNo", label: "Enquiry No" },
          { key: "vessel", label: "Vessel/Flight Name" },
          { key: "voyage", label: "Voyage/Flight No" },
          { key: "placeOfDelivery", label: "Place Of Delivery" },
          { key: "polCountry", label: "POL Country" },
        ]}
        rows={rows}
        emptyMessage="No quotations match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
