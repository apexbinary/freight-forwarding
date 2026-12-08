import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D19 "Tonnage Report Sea" (page 904) —
// Tonnage Air's sea sibling. PP/CC and Onboard Date (distinct from ETD)
// aren't modeled at the booking level — always "—". Twenty/Forty Foot
// counts are derived from container ISO codes; Chargeable Unit reuses the
// existing field added for the Enquiry wizard.
export default async function TonnageSeaPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");
  const clientOrgId = param(sp, "clientOrgId");
  const jobNo = param(sp, "jobNo");

  const seaDepts = ["LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL"] as const;
  const clients = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    department: department ? (department as (typeof seaDepts)[number]) : { in: [...seaDepts] },
    shipmentDate: { gte: from, lte: to },
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      pol: true, pod: true, vessel: true, voyage: true, charges: true, vouchers: true,
      containers: { include: { containerType: true } }, parties: { include: { org: true } }, carrierAgentOrg: true,
    },
    orderBy: { shipmentDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "department", label: "Department", options: seaDepts.map((d) => ({ value: d, label: d.replaceAll("_", " ") })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobNo", label: "Job No." },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Tonnage Report Sea</h1>
      <p className="mb-4 text-sm text-text-dim">Sea shipment tonnage, weight, and GP.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), department, clientOrgId, jobNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "jobStatus", label: "Job Status" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "shipmentDate", label: "Shipment Date" },
          { key: "department", label: "Department" },
          { key: "mblNo", label: "MBL No." },
          { key: "blNo", label: "BL No." },
          { key: "atd", label: "ATD" },
          { key: "ata", label: "ATA" },
          { key: "onboardDate", label: "Onboard Date" },
          { key: "origin", label: "Origin" },
          { key: "pol", label: "Port of Loading" },
          { key: "destination", label: "Destination" },
          { key: "vessel", label: "Vessel Name" },
          { key: "voyage", label: "Voyage No." },
          { key: "ppCc", label: "PP/CC" },
          { key: "pcs", label: "No of Pcs", align: "right" },
          { key: "gWeight", label: "G.Weight", align: "right" },
          { key: "volume", label: "Volume", align: "right" },
          { key: "chargeableUnit", label: "Chargeable Unit" },
          { key: "container", label: "Container", align: "right" },
          { key: "twentyFoot", label: "Twenty Foot", align: "right" },
          { key: "fortyFoot", label: "Forty Foot", align: "right" },
          { key: "pSale", label: "P.Sale", align: "right" },
          { key: "pCost", label: "P.Cost", align: "right" },
          { key: "pGp", label: "P.GP", align: "right" },
          { key: "aSale", label: "A.Sale" },
          { key: "aCost", label: "A.Cost" },
          { key: "aGp", label: "A.GP" },
          { key: "noOfInvoice", label: "No. of Invoice", align: "right" },
          { key: "voidInvoiceCount", label: "Void Invoice Count", align: "right" },
          { key: "noOfPurchaseInvoice", label: "No. of Purchase Invoice", align: "right" },
          { key: "voidPurchaseInvoiceCount", label: "Void Purchase Invoice Count", align: "right" },
          { key: "shipperCode", label: "Shipper Code" },
          { key: "shipperName", label: "Shipper Name" },
          { key: "consigneeCode", label: "Consignee Code" },
          { key: "consigneeName", label: "Consignee Name" },
          { key: "originAgentCode", label: "Origin Agent Code" },
          { key: "originAgentName", label: "Origin Agent Name" },
          { key: "deliveryAgentCode", label: "Delivery Agent Code" },
          { key: "deliveryAgentName", label: "Delivery Agent Name" },
          { key: "notify1Code", label: "Notify1 Code" },
          { key: "notify1Name", label: "Notify1 Name" },
          { key: "documentAgentCode", label: "Document Agent Code" },
          { key: "documentAgentName", label: "Document Agent Name" },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
          const gWeight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
          const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
          const twentyFoot = b.containers.filter((c) => c.containerType?.isoCode?.startsWith("2")).length;
          const fortyFoot = b.containers.filter((c) => c.containerType?.isoCode?.startsWith("4")).length;
          const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
          const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
          const salesInvoices = b.vouchers.filter((v) => v.jtmCode === "SALES_INVOICE");
          const purchaseInvoices = b.vouchers.filter((v) => v.jtmCode === "PURCHASE_INVOICE");
          const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org;
          const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org;
          const originAgent = b.parties.find((p) => p.type === "AGENT")?.org;
          const notify1 = b.parties.find((p) => p.type === "NOTIFY1")?.org;
          const documentAgent = b.parties.find((p) => p.type === "CHA")?.org;
          return {
            key: b.id,
            search: [b.jobNo, b.shipmentNo, b.mblNo, b.hblNo].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? "—"}</Link>
              ),
              jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              shipmentDate: <span className="text-text-dim">{b.shipmentDate ? b.shipmentDate.toLocaleDateString() : "—"}</span>,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
              blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              atd: <span className="text-text-dim">—</span>,
              ata: <span className="text-text-dim">{b.ata ? b.ata.toLocaleDateString() : "—"}</span>,
              onboardDate: <span className="text-text-dim">—</span>,
              origin: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
              pol: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
              destination: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
              vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
              voyage: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
              ppCc: <span className="text-text-dim">—</span>,
              pcs: <span className="text-text-dim">{pcs || "—"}</span>,
              gWeight: <span className="text-text-dim">{gWeight ? gWeight.toFixed(2) : "—"}</span>,
              volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
              chargeableUnit: <span className="text-text-dim">{b.chargeableUnit ?? "—"}</span>,
              container: <span className="text-text-dim">{b.containers.length || "—"}</span>,
              twentyFoot: <span className="text-text-dim">{twentyFoot || "—"}</span>,
              fortyFoot: <span className="text-text-dim">{fortyFoot || "—"}</span>,
              pSale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
              pCost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
              pGp: <span className="text-text-dim">{(sale - cost).toFixed(2)}</span>,
              aSale: <span className="text-text-dim">—</span>,
              aCost: <span className="text-text-dim">—</span>,
              aGp: <span className="text-text-dim">—</span>,
              noOfInvoice: <span className="text-text-dim">{salesInvoices.filter((v) => v.status !== "CANCELLED").length}</span>,
              voidInvoiceCount: <span className="text-text-dim">{salesInvoices.filter((v) => v.status === "CANCELLED").length}</span>,
              noOfPurchaseInvoice: <span className="text-text-dim">{purchaseInvoices.filter((v) => v.status !== "CANCELLED").length}</span>,
              voidPurchaseInvoiceCount: <span className="text-text-dim">{purchaseInvoices.filter((v) => v.status === "CANCELLED").length}</span>,
              shipperCode: <span className="text-text-dim">{shipper?.code ?? "—"}</span>,
              shipperName: <span className="text-text-dim">{shipper?.name ?? "—"}</span>,
              consigneeCode: <span className="text-text-dim">{consignee?.code ?? "—"}</span>,
              consigneeName: <span className="text-text-dim">{consignee?.name ?? "—"}</span>,
              originAgentCode: <span className="text-text-dim">{originAgent?.code ?? "—"}</span>,
              originAgentName: <span className="text-text-dim">{originAgent?.name ?? "—"}</span>,
              deliveryAgentCode: <span className="text-text-dim">{b.carrierAgentOrg?.code ?? "—"}</span>,
              deliveryAgentName: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
              notify1Code: <span className="text-text-dim">{notify1?.code ?? "—"}</span>,
              notify1Name: <span className="text-text-dim">{notify1?.name ?? "—"}</span>,
              documentAgentCode: <span className="text-text-dim">{documentAgent?.code ?? "—"}</span>,
              documentAgentName: <span className="text-text-dim">{documentAgent?.name ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No sea shipments match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
