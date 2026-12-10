import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R6 "Consol Report" (`CONSOLE_REPORT`) — 16
// confirmed result columns. "Agent" maps to the ORIGIN_AGENT party role
// (the most common "Agent" meaning in a consolidation context).
export default async function ConsolReportPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const agentOrgId = param(sp, "agentOrgId");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");

  const agents = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "ORIGIN_AGENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    ...(from || to ? { jobDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(agentOrgId ? { parties: { some: { type: "ORIGIN_AGENT", orgId: agentOrgId } } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: { por: true, pof: true, vessel: true, voyage: true, parties: { include: { org: true } }, containers: { include: { containerType: true } } },
    orderBy: { jobDate: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "agentOrgId", label: "Agent", options: agents.map((a) => ({ value: a.id, label: a.name })) },
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Consol Report</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, agentOrgId, jobNo, shipmentNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No." },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "blNo", label: "BL No." },
          { key: "department", label: "Department" },
          { key: "agent", label: "Agent" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "vesselName", label: "Vessel / Flight Name" },
          { key: "voyageNo", label: "Voyage / Flight No." },
          { key: "pcs", label: "No of Pcs" },
          { key: "volume", label: "Volume" },
          { key: "grossWeight", label: "G.Weight" },
          { key: "teus", label: "No of Teus" },
          { key: "containers", label: "No of Containers" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
          { key: "freightTerms", label: "Freight Terms" },
        ]}
        rows={jobs.map((b): SearchableRow => {
          const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
          const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
          const grossWeight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
          const teus = b.containers.reduce((s, c) => s + Number(c.containerType?.teu ?? 0), 0);
          const agent = b.parties.find((p) => p.type === "ORIGIN_AGENT")?.org.name;
          return {
            key: b.id,
            search: [b.jobNo, b.shipmentNo, b.hblNo].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.jobNo}
                </Link>
              ),
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              agent: <span className="text-text-dim">{agent ?? "—"}</span>,
              etd: <span className="text-text-dim">{b.etd?.toISOString().slice(0, 10) ?? "—"}</span>,
              eta: <span className="text-text-dim">{b.eta?.toISOString().slice(0, 10) ?? "—"}</span>,
              vesselName: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
              voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
              pcs: <span className="text-text-dim">{pcs || "—"}</span>,
              volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
              grossWeight: <span className="text-text-dim">{grossWeight ? grossWeight.toFixed(2) : "—"}</span>,
              teus: <span className="text-text-dim">{teus ? teus.toFixed(2) : "—"}</span>,
              containers: <span className="text-text-dim">{b.containers.length || "—"}</span>,
              origin: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
              destination: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
              freightTerms: <span className="text-text-dim">{b.freightTerms ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No jobs match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
