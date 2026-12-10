import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R16 "Shipment Monitor"
// (`SHIPMENT_MONITOR`, "Booking Monitor List") — 29 confirmed result
// columns.
const STATUS_OPTIONS = [
  "Booked", "Received", "Loaded", "Sailed", "Departed", "Arrived", "Unloaded",
  "Delivered", "Cancelled", "Closed", "Opened", "Picked Up", "ROT Received", "Ready to Invoice",
];

export default async function ShipmentMonitorPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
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
  const status = param(sp, "status");

  const [branches, clients, locations, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(status ? { shipmentStatus: status } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      branch: true,
      controllingBranch: true,
      pol: true,
      pod: true,
      vessel: true,
      voyage: true,
      salesPerson: true,
      containers: true,
      charges: true,
    },
    orderBy: { shipmentDate: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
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
    { type: "text", name: "shipmentNo", label: "Shipment No" },
    { type: "text", name: "hblNo", label: "BL No" },
    { type: "select", name: "status", label: "Status", options: STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Shipment Monitor</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, branchId, clientOrgId, salesPersonId, department, polId, podId, shipmentNo, hblNo, status }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "client", label: "Client" },
            { key: "shipmentNo", label: "Shipment No" },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "shipmentStatus", label: "Shipment Status" },
            { key: "branch", label: "Branch" },
            { key: "department", label: "Department" },
            { key: "controllingBranch", label: "Controlling Branch" },
            { key: "jobNo", label: "Job No" },
            { key: "subjobNo", label: "Subjob No" },
            { key: "jobDate", label: "Job Date" },
            { key: "jobStatus", label: "Job Status" },
            { key: "blNo", label: "BL No" },
            { key: "blDate", label: "BL Date" },
            { key: "vessel", label: "Vessel" },
            { key: "voyageNo", label: "Voyage No" },
            { key: "salesPerson", label: "Salesperson" },
            { key: "origin", label: "Origin" },
            { key: "pol", label: "POL" },
            { key: "etd", label: "ETD" },
            { key: "pod", label: "POD" },
            { key: "eta", label: "ETA" },
            { key: "destination", label: "Destination" },
            { key: "pcs", label: "No of Pcs" },
            { key: "volume", label: "Volume" },
            { key: "grossWeight", label: "Gross Weight" },
            { key: "pSale", label: "P.Sale" },
            { key: "pCost", label: "P.Cost" },
            { key: "pGp", label: "P.GP" },
            { key: "remarks", label: "Remarks" },
          ]}
          rows={shipments.map((b): SearchableRow => {
            const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
            const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
            const grossWeight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
            const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
            const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
            const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";
            return {
              key: b.id,
              search: [b.shipmentNo, b.jobNo, b.clientOrg.name, b.shipmentStatus].filter(Boolean).join(" "),
              cells: {
                client: b.clientOrg.name,
                shipmentNo: (
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.shipmentNo}
                  </Link>
                ),
                shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
                shipmentStatus: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
                branch: <span className="text-text-dim">{b.branch.name}</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                controllingBranch: <span className="text-text-dim">{b.controllingBranch?.name ?? "—"}</span>,
                jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
                subjobNo: <span className="text-text-dim">—</span>,
                jobDate: <span className="text-text-dim">{d(b.jobDate)}</span>,
                jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
                blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                blDate: <span className="text-text-dim">{d(b.hblDate)}</span>,
                vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
                voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
                salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
                origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                pol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                etd: <span className="text-text-dim">{d(b.etd)}</span>,
                pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                eta: <span className="text-text-dim">{d(b.eta)}</span>,
                destination: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                pcs: <span className="text-text-dim">{pcs || "—"}</span>,
                volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
                grossWeight: <span className="text-text-dim">{grossWeight ? grossWeight.toFixed(2) : "—"}</span>,
                pSale: <span className="text-text-dim">{sale ? sale.toFixed(2) : "—"}</span>,
                pCost: <span className="text-text-dim">{cost ? cost.toFixed(2) : "—"}</span>,
                pGp: <span className="text-text-dim">{sale || cost ? (sale - cost).toFixed(2) : "—"}</span>,
                remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
              },
            };
          })}
          emptyMessage="No shipments match this filter."
          searchPlaceholder="Refine within these results…"
        />
      </div>
    </div>
  );
}
