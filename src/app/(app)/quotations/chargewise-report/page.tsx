import type { ReactNode } from "react";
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

function normalize(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// 04 Q5's 9 named charge columns, matched against ChargeMaster.name
// (normalized to ignore case/spacing/punctuation). Anything on a
// booking's charge lines that doesn't match one of these rolls into
// "Other Charges" rather than being silently dropped.
const KNOWN_CHARGES: { key: string; label: string; match: string }[] = [
  { key: "oceanFreight", label: "Ocean Freight", match: normalize("Ocean Freight") },
  { key: "agencyFee", label: "Agency Fee", match: normalize("Agency Fee") },
  { key: "customClearanceFee", label: "Custom Clearance Fee", match: normalize("Custom Clearance Fee") },
  { key: "chcCharges", label: "Chc Charges", match: normalize("Chc Charges") },
  { key: "blFee", label: "BL Fee", match: normalize("BL Fee") },
  { key: "ensAcdAfr", label: "ENS / ACD / AFR", match: normalize("ENS ACD AFR") },
  { key: "transportationCharges", label: "Transportation Charges", match: normalize("Transportation Charges") },
  { key: "solasAdminFee", label: "Solas Admin Fee", match: normalize("Solas Admin Fee") },
  { key: "gst18", label: "Goods And Service Tax 18%", match: normalize("Goods And Service Tax 18%") },
];

export default async function ChargewiseReportPage({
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
          pol: true,
          pod: true,
          salesPerson: true,
          carrierOrg: true,
          containers: true,
          charges: { include: { chargeMaster: true } },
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

  const rows: SearchableRow[] = quotations.map((q, i) => {
    const b = q.booking;
    const pcs = sum(b.containers.map((c) => c.pcs));
    const weight = sum(b.containers.map((c) => c.grossWeight));
    const volume = sum(b.containers.map((c) => c.volume));

    const chargeBuckets = new Map<string, number>();
    let otherCharges = 0;
    for (const c of b.charges) {
      const amount = Number(c.qty) * Number(c.saleRate);
      const bucket = KNOWN_CHARGES.find((k) => k.match === normalize(c.chargeMaster.name));
      if (bucket) {
        chargeBuckets.set(bucket.key, (chargeBuckets.get(bucket.key) ?? 0) + amount);
      } else {
        otherCharges += amount;
      }
    }

    const cells: Record<string, ReactNode> = {
      sno: <span className="text-text-dim">{i + 1}</span>,
      client: b.clientOrg.name,
      branch: <span className="text-text-dim">{b.branch.name}</span>,
      quoteNo: (
        <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
          {q.quoteNo}
        </Link>
      ),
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
      userName: <span className="text-text-dim">{q.createdBy?.displayName ?? "—"}</span>,
      salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
      incoTerm: <span className="text-text-dim">{b.incoTerm ?? "—"}</span>,
      carrier: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
      remarks: <span className="text-text-dim">{q.remarks ?? "—"}</span>,
      shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
      jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
      pcs: <span className="text-text-dim">{fmt(pcs)}</span>,
      weight: <span className="text-text-dim">{fmt(weight)}</span>,
      volume: <span className="text-text-dim">{fmt(volume)}</span>,
      otherCharges: <span className="text-text-dim">{fmt(otherCharges)}</span>,
      hblNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
    };
    for (const k of KNOWN_CHARGES) {
      cells[k.key] = <span className="text-text-dim">{fmt(chargeBuckets.get(k.key) ?? 0)}</span>;
    }

    return {
      key: q.id,
      search: [q.quoteNo, b.clientOrg.name, b.enquiryNo, q.status, b.jobNo, b.shipmentNo].filter(Boolean).join(" "),
      cells,
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">All Quotations Chargewise</h1>
      <p className="mb-4 text-sm text-text-dim">Quotations with their charge lines broken out by charge type.</p>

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
          { key: "sno", label: "S.No" },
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
          { key: "userName", label: "User Name" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "incoTerm", label: "INCO Term" },
          { key: "carrier", label: "Carrier" },
          { key: "remarks", label: "Remarks" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "jobNo", label: "Job No" },
          { key: "pcs", label: "No of Pcs", align: "right" },
          { key: "weight", label: "G.Weight", align: "right" },
          { key: "volume", label: "Volume", align: "right" },
          ...KNOWN_CHARGES.map((k) => ({ key: k.key, label: k.label, align: "right" as const })),
          { key: "otherCharges", label: "Other Charges", align: "right" },
          { key: "hblNo", label: "HBL No" },
        ]}
        rows={rows}
        emptyMessage="No quotations match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
