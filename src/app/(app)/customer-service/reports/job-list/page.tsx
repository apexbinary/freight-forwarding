import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R8 "Job List - CS" (`JOB_LIST`, "Job List
// Report") — 46 confirmed result columns. "Division" has no matching field
// anywhere on Booking (only SalaryPayment has a divisionId) — left blank,
// not guessed. Cross Trade derived the same way as Buyer Consolidation
// (R2): origin vs. destination country mismatch.
export default async function JobListCsPage({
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
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");

  const [clients, users] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    ...(from || to ? { jobDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(status ? { jobStatus: { contains: status, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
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
      voyage: true,
      salesPerson: true,
      createdBy: true,
      carrierOrg: true,
      carrierAgentOrg: true,
      commodity: true,
      parties: { include: { org: true } },
      containers: true,
      charges: true,
      childShipments: { select: { id: true } },
    },
    orderBy: { jobDate: "desc" },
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
    { type: "text", name: "status", label: "Status" },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Job List - CS</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, department, clientOrgId, salesPersonId, status, jobNo, shipmentNo }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "jobNo", label: "Job No" },
            { key: "jobDate", label: "Job Date" },
            { key: "jobStatus", label: "Job Status" },
            { key: "subjobNo", label: "Subjob No" },
            { key: "division", label: "Division" },
            { key: "department", label: "Department" },
            { key: "shipmentNo", label: "Shipment No" },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "client", label: "Client" },
            { key: "shipper", label: "Shipper" },
            { key: "consignee", label: "Consignee" },
            { key: "originAgent", label: "Origin Agent" },
            { key: "blNo", label: "BL/HAWB No" },
            { key: "blDate", label: "BL/HAWB Date" },
            { key: "mblNo", label: "MBL/MAWB No" },
            { key: "mblDate", label: "MBL/MAWB Date" },
            { key: "referenceNo", label: "Reference No" },
            { key: "deliveryAgent", label: "Delivery Agent" },
            { key: "carrierAgent", label: "Carrier Agent" },
            { key: "notify1", label: "Notify1" },
            { key: "notify2", label: "Notify2" },
            { key: "salesPerson", label: "Sales Person" },
            { key: "vesselName", label: "Vessel/Flight Name" },
            { key: "voyageNo", label: "Voyage/Flight No" },
            { key: "porName", label: "POR Name" },
            { key: "polName", label: "POL Name" },
            { key: "polEtd", label: "POL ETD" },
            { key: "podName", label: "POD Name" },
            { key: "podEta", label: "POD ETA" },
            { key: "pofName", label: "POF Name" },
            { key: "crossTrade", label: "Cross Trade" },
            { key: "bkgPcs", label: "Bkg.PCS" },
            { key: "bkgVolume", label: "Bkg.Volume" },
            { key: "bkgGweight", label: "Bkg.Gweight" },
            { key: "pcs", label: "PCS" },
            { key: "volume", label: "Volume" },
            { key: "weight", label: "Weight" },
            { key: "pSale", label: "P.Sale (INR)" },
            { key: "pCost", label: "P.Cost (INR)" },
            { key: "pGp", label: "P.GP (INR)" },
            { key: "createdBy", label: "Created By" },
            { key: "containerNo", label: "Container No." },
            { key: "carrierName", label: "Carrier Name" },
            { key: "commodityDescription", label: "Commodity Description" },
            { key: "routed", label: "Routed" },
            { key: "routedBy", label: "Routed By" },
          ]}
          rows={jobs.map((b): SearchableRow => {
            const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
            const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
            const weight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
            const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
            const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
            const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
            const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
            const originAgent = b.parties.find((p) => p.type === "ORIGIN_AGENT")?.org.name;
            const deliveryAgent = b.parties.find((p) => p.type === "DELIVERY_AGENT")?.org.name;
            const notify1 = b.parties.find((p) => p.type === "NOTIFY1")?.org.name;
            const notify2 = b.parties.find((p) => p.type === "NOTIFY2")?.org.name;
            const containerNo = b.containers[0]?.containerNo;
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
                division: <span className="text-text-dim">—</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
                shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
                client: b.clientOrg.name,
                shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
                consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
                originAgent: <span className="text-text-dim">{originAgent ?? "—"}</span>,
                blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                blDate: <span className="text-text-dim">{d(b.hblDate)}</span>,
                mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
                mblDate: <span className="text-text-dim">{d(b.mblDate)}</span>,
                referenceNo: <span className="text-text-dim">{b.documentRefNo ?? "—"}</span>,
                deliveryAgent: <span className="text-text-dim">{deliveryAgent ?? "—"}</span>,
                carrierAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
                notify1: <span className="text-text-dim">{notify1 ?? "—"}</span>,
                notify2: <span className="text-text-dim">{notify2 ?? "—"}</span>,
                salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
                vesselName: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
                voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
                porName: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
                polName: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                polEtd: <span className="text-text-dim">{d(b.etd)}</span>,
                podName: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                podEta: <span className="text-text-dim">{d(b.eta)}</span>,
                pofName: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
                crossTrade: <span className="text-text-dim">{crossTrade}</span>,
                bkgPcs: <span className="text-text-dim">{b.plannedPcs ?? "—"}</span>,
                bkgVolume: <span className="text-text-dim">{b.volume ? Number(b.volume).toFixed(3) : "—"}</span>,
                bkgGweight: <span className="text-text-dim">{b.grossWeight ? Number(b.grossWeight).toFixed(2) : "—"}</span>,
                pcs: <span className="text-text-dim">{pcs || "—"}</span>,
                volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
                weight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
                pSale: <span className="text-text-dim">{sale ? sale.toFixed(2) : "—"}</span>,
                pCost: <span className="text-text-dim">{cost ? cost.toFixed(2) : "—"}</span>,
                pGp: <span className="text-text-dim">{sale || cost ? (sale - cost).toFixed(2) : "—"}</span>,
                createdBy: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
                containerNo: <span className="text-text-dim">{containerNo ?? "—"}</span>,
                carrierName: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
                commodityDescription: <span className="text-text-dim">{b.commodity?.description ?? b.commodityDescription ?? "—"}</span>,
                routed: <span className="text-text-dim">{b.routed ?? "—"}</span>,
                routedBy: <span className="text-text-dim">{b.routedBy ?? "—"}</span>,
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
