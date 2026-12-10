import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R12 "Pending Arrival" (`PENDING_ARRIVAL`)
// — 9 confirmed result columns. "Pending" = not yet past Arrived in the
// shipment lifecycle.
const ARRIVED_STATUSES = ["Arrived", "Unloaded", "Delivered", "Closed", "Cancelled"];

export default async function PendingArrivalPage({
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
  const shipmentNo = param(sp, "shipmentNo");
  const department = param(sp, "department");

  const [clients] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    shipmentStatus: { notIn: ARRIVED_STATUSES },
    ...(from || to ? { eta: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(department ? { department: department as Department } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, pol: true, pod: true },
    orderBy: { eta: "asc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date (ETA)" },
    { type: "text", name: "to", label: "To Date (ETA)" },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map(
        (d) => ({ value: d, label: d.replaceAll("_", " ") })
      ),
    },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Pending Arrival</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, clientOrgId, jobNo, shipmentNo, department }} />

      <SearchableTable
        columns={[
          { key: "shipmentNo", label: "Shipment No" },
          { key: "jobNo", label: "Job No" },
          { key: "shipmentDate", label: "Shipment Date" },
          { key: "status", label: "Status" },
          { key: "client", label: "Client" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
        ]}
        rows={shipments.map((b): SearchableRow => ({
          key: b.id,
          search: [b.shipmentNo, b.jobNo, b.clientOrg.name, b.shipmentStatus].filter(Boolean).join(" "),
          cells: {
            shipmentNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                {b.shipmentNo}
              </Link>
            ),
            jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
            shipmentDate: <span className="text-text-dim">{b.shipmentDate?.toISOString().slice(0, 10) ?? "—"}</span>,
            status: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
            client: b.clientOrg.name,
            etd: <span className="text-text-dim">{b.etd?.toISOString().slice(0, 10) ?? "—"}</span>,
            eta: <span className="text-text-dim">{b.eta?.toISOString().slice(0, 10) ?? "—"}</span>,
            origin: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
            destination: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
          },
        }))}
        emptyMessage="No pending arrivals match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
