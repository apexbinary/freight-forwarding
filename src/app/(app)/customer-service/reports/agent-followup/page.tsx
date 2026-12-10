import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R1 "Agent Followup" (`AGENT_FOLLOWUP`) —
// the reference app returned zero rows for every filter combination tried
// live, so result columns were never confirmed. Columns below are a
// best-fit built from the confirmed filters (Origin Agent, Shipment No)
// plus the shipment fields a followup list would need, not a guess at a
// hidden data model.
export default async function AgentFollowupPage({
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
  const shipmentNo = param(sp, "shipmentNo");

  const agents = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "ORIGIN_AGENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    parties: { some: { type: "ORIGIN_AGENT" } },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(agentOrgId ? { parties: { some: { type: "ORIGIN_AGENT", orgId: agentOrgId } } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, parties: { include: { org: true } } },
    orderBy: { shipmentDate: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "agentOrgId", label: "Origin Agent", options: agents.map((a) => ({ value: a.id, label: a.name })) },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Agent Followup</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, agentOrgId, shipmentNo }} />

      <SearchableTable
        columns={[
          { key: "shipmentNo", label: "Shipment No" },
          { key: "shipmentDate", label: "Shipment Date" },
          { key: "status", label: "Status" },
          { key: "originAgent", label: "Origin Agent" },
          { key: "client", label: "Client" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={shipments.map((b): SearchableRow => {
          const originAgent = b.parties.find((p) => p.type === "ORIGIN_AGENT")?.org.name;
          return {
            key: b.id,
            search: [b.shipmentNo, originAgent, b.clientOrg.name].filter(Boolean).join(" "),
            cells: {
              shipmentNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.shipmentNo}
                </Link>
              ),
              shipmentDate: <span className="text-text-dim">{b.shipmentDate?.toISOString().slice(0, 10) ?? "—"}</span>,
              status: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
              originAgent: <span className="text-text-dim">{originAgent ?? "—"}</span>,
              client: b.clientOrg.name,
              etd: <span className="text-text-dim">{b.etd?.toISOString().slice(0, 10) ?? "—"}</span>,
              eta: <span className="text-text-dim">{b.eta?.toISOString().slice(0, 10) ?? "—"}</span>,
              remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No shipments with an origin agent match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
