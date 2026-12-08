import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D6 "ETA Followup" (page 868).
// Origin Agent reuses the BookingParty AGENT party type (distinct from
// Delivery Agent, which reuses the existing carrierAgentOrg field — same
// mapping already established on BOE Dashboard).
export default async function EtaFollowupPage({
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

  const clients = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    eta: { gte: from, lte: to },
    ...(department ? { department: department as Department } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      branch: true, clientOrg: true, pol: true, pod: true, por: true, placeOfDelivery: true,
      vessel: true, voyage: true, carrierAgentOrg: true, salesPerson: true,
      containers: { include: { containerType: true } },
      parties: { include: { org: true } },
    },
    orderBy: { eta: "asc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobNo", label: "Job No" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">ETA Followup</h1>
      <p className="mb-4 text-sm text-text-dim">Jobs with upcoming/overdue ETAs.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), department, clientOrgId, jobNo }} />

      <SearchableTable
        columns={[
          { key: "polName", label: "POL Name" },
          { key: "polEtd", label: "POL ETD" },
          { key: "podName", label: "POD Name" },
          { key: "podEta", label: "POD ETA" },
          { key: "branchName", label: "Branch Name" },
          { key: "jobNo", label: "Job No" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "jobDate", label: "Job Date" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "serviceType", label: "Service Type" },
          { key: "blNo", label: "BL No" },
          { key: "shipper", label: "Shipper" },
          { key: "consignee", label: "Consignee" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "vessel", label: "Vessel/Flight Name" },
          { key: "voyage", label: "Voyage/Flight No" },
          { key: "pcs", label: "No of Pcs" },
          { key: "weight", label: "G.Weight" },
          { key: "volume", label: "Volume" },
          { key: "containerType", label: "Container Type" },
          { key: "porName", label: "POR Name" },
          { key: "originAgent", label: "Origin Agent" },
          { key: "deliveryAgent", label: "Delivery Agent" },
          { key: "notify1", label: "Notify1" },
          { key: "placeOfDelivery", label: "Place of Delivery" },
          { key: "remarks", label: "Remarks" },
          { key: "mblNo", label: "MBL/MAWB No." },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
          const weight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
          const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
          const containerTypes = [...new Set(b.containers.map((c) => c.containerType?.isoCode).filter(Boolean))].join(", ");
          const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
          const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
          const originAgent = b.parties.find((p) => p.type === "AGENT")?.org.name;
          const notify1 = b.parties.find((p) => p.type === "NOTIFY1")?.org.name;
          return {
            key: b.id,
            search: [b.jobNo, b.clientOrg.name, b.hblNo, b.mblNo].filter(Boolean).join(" "),
            cells: {
              polName: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
              polEtd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
              podName: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
              podEta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
              branchName: <span className="text-text-dim">{b.branch.name}</span>,
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? b.shipmentNo ?? b.enquiryNo}</Link>
              ),
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              client: b.clientOrg.name,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              serviceType: <span className="text-text-dim">{b.serviceType ?? "—"}</span>,
              blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
              consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
              salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
              vessel: <span className="text-text-dim">{b.vessel?.name ?? b.flightName ?? "—"}</span>,
              voyage: <span className="text-text-dim">{b.voyage?.voyageNo ?? b.flightNo ?? "—"}</span>,
              pcs: <span className="text-text-dim">{pcs || "—"}</span>,
              weight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
              volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
              containerType: <span className="text-text-dim">{containerTypes || "—"}</span>,
              porName: <span className="text-text-dim">{b.por?.name ?? "—"}</span>,
              originAgent: <span className="text-text-dim">{originAgent ?? "—"}</span>,
              deliveryAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
              notify1: <span className="text-text-dim">{notify1 ?? "—"}</span>,
              placeOfDelivery: <span className="text-text-dim">{b.placeOfDelivery?.name ?? "—"}</span>,
              remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
              mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
