import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D18 "Tonnage Report Air" (page 905).
// A.Sale/A.Cost/A.GP ("actual", vs. the P.* "planned" figures) aren't
// modeled — this clone's BookingCharge has no planned-vs-actual distinction
// — always "—". C.Wgt (chargeable weight) isn't modeled either (no volume-
// vs-weight chargeable calc exists) — always "—". Document Agent reuses the
// BookingParty CHA (Customs House Agent) party type as the closest existing
// concept.
export default async function TonnageAirPage({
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
  const branchId = param(sp, "branchId");

  const [clients, branches] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } }, orderBy: { name: "asc" } }),
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    department: department ? (department as "AIR_EXPORT" | "AIR_IMPORT") : { in: ["AIR_EXPORT", "AIR_IMPORT"] },
    shipmentDate: { gte: from, lte: to },
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(branchId ? { branchId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      branch: true, pol: true, pod: true, charges: true, vouchers: true,
      containers: true, parties: { include: { org: true } }, carrierAgentOrg: true,
    },
    orderBy: { shipmentDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "department", label: "Department", options: [{ value: "AIR_EXPORT", label: "AIR EXPORT" }, { value: "AIR_IMPORT", label: "AIR IMPORT" }] },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobNo", label: "Job No." },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Tonnage Report Air</h1>
      <p className="mb-4 text-sm text-text-dim">Air shipment tonnage, weight, and GP.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), department, clientOrgId, jobNo, branchId }} />

      <SearchableTable
        columns={[
          { key: "branch", label: "Branch" },
          { key: "jobNo", label: "Job No." },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "shipmentDate", label: "Shipment Date" },
          { key: "department", label: "Department" },
          { key: "mawbNo", label: "MAWB No." },
          { key: "hawbNo", label: "HAWB No." },
          { key: "atd", label: "ATD" },
          { key: "ata", label: "ATA" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
          { key: "flightName", label: "Flight Name" },
          { key: "flightNo", label: "Flight No." },
          { key: "freightTerms", label: "Freight Terms" },
          { key: "gWeight", label: "G.Weight", align: "right" },
          { key: "cWgt", label: "C.Wgt" },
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
          const gWeight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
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
              branch: <span className="text-text-dim">{b.branch.name}</span>,
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? "—"}</Link>
              ),
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              shipmentDate: <span className="text-text-dim">{b.shipmentDate ? b.shipmentDate.toLocaleDateString() : "—"}</span>,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              mawbNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
              hawbNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              atd: <span className="text-text-dim">—</span>,
              ata: <span className="text-text-dim">{b.ata ? b.ata.toLocaleDateString() : "—"}</span>,
              origin: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
              destination: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
              flightName: <span className="text-text-dim">{b.flightName ?? "—"}</span>,
              flightNo: <span className="text-text-dim">{b.flightNo ?? "—"}</span>,
              freightTerms: <span className="text-text-dim">{b.freightTerms ?? "—"}</span>,
              gWeight: <span className="text-text-dim">{gWeight ? gWeight.toFixed(2) : "—"}</span>,
              cWgt: <span className="text-text-dim">—</span>,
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
        emptyMessage="No air shipments match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
