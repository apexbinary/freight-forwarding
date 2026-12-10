import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R4 "Clientwise GP" (`CLIENTWISE_GP`) — 8
// confirmed result columns. P(rovisional)/A(ctual) sale-cost-GP were
// observed identical in every sample row live, so both read from the same
// BookingCharge aggregation here (no separate "actual" costing data model
// exists in this clone).
export default async function ClientwiseGpPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const clientOrgId = param(sp, "clientOrgId");

  const clients = await prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, charges: true },
    orderBy: { shipmentDate: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Clientwise GP</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, clientOrgId }} />

      <SearchableTable
        columns={[
          { key: "view", label: "" },
          { key: "client", label: "Client" },
          { key: "status", label: "Status" },
          { key: "pSale", label: "P Sale" },
          { key: "pCost", label: "P Cost" },
          { key: "pGp", label: "P GP" },
          { key: "aSale", label: "A Sale" },
          { key: "aCost", label: "A Cost" },
          { key: "aGp", label: "A GP" },
        ]}
        rows={shipments.map((b): SearchableRow => {
          const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
          const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
          const gp = sale - cost;
          return {
            key: b.id,
            search: [b.clientOrg.name, b.shipmentNo, b.shipmentStatus].filter(Boolean).join(" "),
            cells: {
              view: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  View
                </Link>
              ),
              client: b.clientOrg.name,
              status: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
              pSale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
              pCost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
              pGp: <span className="text-text-dim">{gp.toFixed(2)}</span>,
              aSale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
              aCost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
              aGp: <span className="text-text-dim">{gp.toFixed(2)}</span>,
            },
          };
        })}
        emptyMessage="No shipments match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
