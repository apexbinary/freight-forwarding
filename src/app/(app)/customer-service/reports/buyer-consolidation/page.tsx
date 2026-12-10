import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R2 "Buyer Consolidation Report"
// (`BOOKING_LIST`) — 25 confirmed result columns. "Cross Trade" has no
// dedicated column anywhere in this clone — derived here as "Yes" when
// origin and destination countries differ from each other (the closest
// reasonable reading of the term, not a stored flag).
const STATUS_OPTIONS = [
  "Booked", "Received", "Loaded", "Sailed", "Departed", "Arrived", "Unloaded",
  "Delivered", "Cancelled", "Closed", "Opened", "Picked Up", "ROT Received", "Ready to Invoice",
];

export default async function BuyerConsolidationPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const department = param(sp, "department");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const status = param(sp, "status");
  const shipmentNo = param(sp, "shipmentNo");

  const [clients, users] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(status ? { shipmentStatus: status } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      por: { include: { country: true } },
      pol: true,
      pod: true,
      pof: { include: { country: true } },
      voyage: true,
      salesPerson: true,
      parties: { include: { org: true } },
      containers: true,
      charges: true,
    },
    orderBy: { shipmentDate: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map(
        (d) => ({ value: d, label: d.replaceAll("_", " ") })
      ),
    },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "status", label: "Status", options: STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Buyer Consolidation Report</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, department, clientOrgId, salesPersonId, status, shipmentNo }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "shipmentNo", label: "Shipment No" },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "status", label: "Status" },
            { key: "blNo", label: "BL No" },
            { key: "mblNo", label: "MBL No" },
            { key: "client", label: "Client" },
            { key: "origin", label: "Origin" },
            { key: "shipper", label: "Shipper" },
            { key: "buyer", label: "Buyer / Consignee" },
            { key: "referenceNo", label: "Reference No" },
            { key: "flightName", label: "Flight Name" },
            { key: "voyageNo", label: "Voyage No" },
            { key: "crossTrade", label: "Cross Trade" },
            { key: "etd", label: "ETD" },
            { key: "eta", label: "ETA" },
            { key: "por", label: "POR" },
            { key: "pod", label: "POD" },
            { key: "pof", label: "POF" },
            { key: "pcs", label: "Pcs" },
            { key: "volume", label: "Volume" },
            { key: "weight", label: "Weight" },
            { key: "pIncome", label: "P.Income" },
            { key: "pExpense", label: "P.Expense" },
            { key: "pGp", label: "P.GP" },
            { key: "salesPerson", label: "Sales person" },
          ]}
          rows={shipments.map((b): SearchableRow => {
            const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
            const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
            const weight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
            const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
            const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
            const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
            const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
            const crossTrade = b.por?.country && b.pof?.country && b.por.country.id !== b.pof.country.id ? "Yes" : "No";
            const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";
            return {
              key: b.id,
              search: [b.shipmentNo, b.clientOrg.name, b.hblNo, b.mblNo].filter(Boolean).join(" "),
              cells: {
                shipmentNo: (
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.shipmentNo}
                  </Link>
                ),
                shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
                status: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
                blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
                client: b.clientOrg.name,
                origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
                buyer: <span className="text-text-dim">{consignee ?? "—"}</span>,
                referenceNo: <span className="text-text-dim">{b.documentRefNo ?? "—"}</span>,
                flightName: <span className="text-text-dim">{b.flightName ?? "—"}</span>,
                voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
                crossTrade: <span className="text-text-dim">{crossTrade}</span>,
                etd: <span className="text-text-dim">{d(b.etd)}</span>,
                eta: <span className="text-text-dim">{d(b.eta)}</span>,
                por: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
                pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                pof: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
                pcs: <span className="text-text-dim">{pcs || "—"}</span>,
                volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
                weight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
                pIncome: <span className="text-text-dim">{sale ? sale.toFixed(2) : "—"}</span>,
                pExpense: <span className="text-text-dim">{cost ? cost.toFixed(2) : "—"}</span>,
                pGp: <span className="text-text-dim">{sale || cost ? (sale - cost).toFixed(2) : "—"}</span>,
                salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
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
