import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R5 "Clientwise GP With Job Details"
// (`CS_CLIENTWISE_GP_WITH_JOB`) — 12 confirmed result columns. Same
// P/A-identical simplification as Clientwise GP (R4).
export default async function ClientwiseGpWithJobDetailsPage({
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
  const jobNo = param(sp, "jobNo");

  const clients = await prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    ...(from || to ? { jobDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, charges: true, childShipments: { select: { id: true } } },
    orderBy: { jobDate: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobNo", label: "Job No" },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Clientwise GP With Job Details</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, clientOrgId, jobNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "date", label: "Date" },
          { key: "client", label: "Client" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "subjobNo", label: "Subjob No." },
          { key: "status", label: "Status" },
          { key: "pSale", label: "P Sale" },
          { key: "pCost", label: "P Cost" },
          { key: "pGp", label: "P GP" },
          { key: "aSale", label: "A Sale" },
          { key: "aCost", label: "A Cost" },
          { key: "aGp", label: "A GP" },
        ]}
        rows={jobs.map((b): SearchableRow => {
          const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
          const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
          const gp = sale - cost;
          return {
            key: b.id,
            search: [b.jobNo, b.shipmentNo, b.clientOrg.name, b.jobStatus].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.jobNo}
                </Link>
              ),
              date: <span className="text-text-dim">{b.jobDate?.toISOString().slice(0, 10) ?? "—"}</span>,
              client: b.clientOrg.name,
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              subjobNo: <span className="text-text-dim">{b.childShipments.length || "—"}</span>,
              status: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
              pSale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
              pCost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
              pGp: <span className="text-text-dim">{gp.toFixed(2)}</span>,
              aSale: <span className="text-text-dim">{sale.toFixed(2)}</span>,
              aCost: <span className="text-text-dim">{cost.toFixed(2)}</span>,
              aGp: <span className="text-text-dim">{gp.toFixed(2)}</span>,
            },
          };
        })}
        emptyMessage="No jobs match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
