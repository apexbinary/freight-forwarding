import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R7 "DSR Report" (`DSR_REPORT`) — 39
// confirmed result columns (Client is a required filter live; kept
// optional here since this clone doesn't block empty-filter submits
// anywhere else). The reference lists two separate "HBL/HAWB No." columns
// (a confirmed vendor quirk, not modeled as two). "Employee" maps to Sales
// Person — the only person-role column with no other confirmed meaning.
const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
  { value: "BL_DATE", label: "B/L Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

export default async function DsrReportPage({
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
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const jobNo = param(sp, "jobNo");
  const mblNo = param(sp, "mblNo");
  const shipmentNo = param(sp, "shipmentNo");
  const hblNo = param(sp, "hblNo");
  const containerNo = param(sp, "containerNo");

  const dateColumn =
    dateField === "ATD_ETD" ? "etd" : dateField === "ATA_ETA" ? "eta" : dateField === "CREATED_DATE" ? "createdAt" : dateField === "BL_DATE" ? "hblDate" : dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";

  const [branches, clients, locations, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    ...(from || to ? { [dateColumn]: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(containerNo ? { containers: { some: { containerNo: { contains: containerNo, mode: "insensitive" } } } } : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      por: { include: { country: true } },
      pol: true,
      pod: true,
      pof: { include: { country: true } },
      vessel: true,
      salesPerson: true,
      createdBy: true,
      parties: { include: { org: true } },
      containers: true,
      childShipments: { select: { id: true } },
    },
    orderBy: { [dateColumn]: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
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
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "mblNo", label: "MBL / MAWB No." },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "text", name: "hblNo", label: "HBL / HAWB No." },
    { type: "text", name: "containerNo", label: "Container No." },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">DSR Report</h1>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ dateField, from, to, branchId, clientOrgId, salesPersonId, department, polId, podId, jobNo, mblNo, shipmentNo, hblNo, containerNo }}
      />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "jobNo", label: "Job No." },
            { key: "jobDate", label: "Job Date" },
            { key: "jobStatus", label: "Job Status" },
            { key: "subjobNo", label: "Subjob No." },
            { key: "shipmentNo", label: "Shipment No." },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "shipmentStatus", label: "Shipment Status" },
            { key: "organization", label: "Organization" },
            { key: "department", label: "Department" },
            { key: "division", label: "Division" },
            { key: "hblNo", label: "HBL/HAWB No." },
            { key: "mblNo", label: "MBL/MAWB No." },
            { key: "mblDate", label: "MBL/MAWB Date" },
            { key: "refNo", label: "Ref No." },
            { key: "shipper", label: "Shipper" },
            { key: "consignee", label: "Consignee" },
            { key: "originAgent", label: "Origin Agent" },
            { key: "deliveryAgent", label: "Delivery Agent" },
            { key: "carrierAgent", label: "Carrier Agent" },
            { key: "notify1", label: "Notify1" },
            { key: "notify2", label: "Notify2" },
            { key: "employee", label: "Employee" },
            { key: "vesselName", label: "Vessel/Flight Name" },
            { key: "vesselNo", label: "Vessel/Flight No." },
            { key: "etd", label: "ETD" },
            { key: "eta", label: "ETA" },
            { key: "porName", label: "POR Name" },
            { key: "polName", label: "POL Name" },
            { key: "podName", label: "POD Name" },
            { key: "pofName", label: "POF Name" },
            { key: "bkgPcs", label: "BKG PCS" },
            { key: "bkgGWeight", label: "BKG G.Weight" },
            { key: "bkgVolume", label: "BKG Volume" },
            { key: "pcs", label: "No.of Pcs" },
            { key: "gWeight", label: "G.Weight" },
            { key: "volume", label: "Volume" },
            { key: "crossTrade", label: "Cross Trade" },
            { key: "createdBy", label: "Created By" },
          ]}
          rows={jobs.map((b): SearchableRow => {
            const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
            const gWeight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
            const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
            const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
            const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
            const originAgent = b.parties.find((p) => p.type === "ORIGIN_AGENT")?.org.name;
            const deliveryAgent = b.parties.find((p) => p.type === "DELIVERY_AGENT")?.org.name;
            const carrierAgent = b.parties.find((p) => p.type === "CARRIER")?.org.name;
            const notify1 = b.parties.find((p) => p.type === "NOTIFY1")?.org.name;
            const notify2 = b.parties.find((p) => p.type === "NOTIFY2")?.org.name;
            const crossTrade = b.por?.country && b.pof?.country && b.por.country.id !== b.pof.country.id ? "Yes" : "No";
            const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";
            return {
              key: b.id,
              search: [b.jobNo, b.shipmentNo, b.clientOrg.name, b.hblNo, b.mblNo].filter(Boolean).join(" "),
              cells: {
                jobNo: (
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.jobNo}
                  </Link>
                ),
                jobDate: <span className="text-text-dim">{d(b.jobDate)}</span>,
                jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
                subjobNo: <span className="text-text-dim">{b.childShipments.length || "—"}</span>,
                shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
                shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
                shipmentStatus: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
                organization: b.clientOrg.name,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                division: <span className="text-text-dim">—</span>,
                hblNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
                mblDate: <span className="text-text-dim">{d(b.mblDate)}</span>,
                refNo: <span className="text-text-dim">{b.documentRefNo ?? "—"}</span>,
                shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
                consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
                originAgent: <span className="text-text-dim">{originAgent ?? "—"}</span>,
                deliveryAgent: <span className="text-text-dim">{deliveryAgent ?? "—"}</span>,
                carrierAgent: <span className="text-text-dim">{carrierAgent ?? "—"}</span>,
                notify1: <span className="text-text-dim">{notify1 ?? "—"}</span>,
                notify2: <span className="text-text-dim">{notify2 ?? "—"}</span>,
                employee: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
                vesselName: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
                vesselNo: <span className="text-text-dim">{b.flightNo ?? "—"}</span>,
                etd: <span className="text-text-dim">{d(b.etd)}</span>,
                eta: <span className="text-text-dim">{d(b.eta)}</span>,
                porName: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
                polName: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                podName: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                pofName: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
                bkgPcs: <span className="text-text-dim">{b.plannedPcs ?? "—"}</span>,
                bkgGWeight: <span className="text-text-dim">{b.grossWeight ? Number(b.grossWeight).toFixed(2) : "—"}</span>,
                bkgVolume: <span className="text-text-dim">{b.volume ? Number(b.volume).toFixed(3) : "—"}</span>,
                pcs: <span className="text-text-dim">{pcs || "—"}</span>,
                gWeight: <span className="text-text-dim">{gWeight ? gWeight.toFixed(2) : "—"}</span>,
                volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
                crossTrade: <span className="text-text-dim">{crossTrade}</span>,
                createdBy: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
              },
            };
          })}
          emptyMessage="No jobs match this filter."
          searchPlaceholder="Refine within these results…"
        />
      </div>
    </div>
  );
}
