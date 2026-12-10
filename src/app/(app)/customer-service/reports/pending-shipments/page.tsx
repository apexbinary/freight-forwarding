import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R13 "Pending Shipments"
// (`PENDING_BOOKINGS`) — 9 confirmed result columns. "Pending" = not yet
// Closed/Cancelled.
const CLOSED_STATUSES = ["Closed", "Cancelled", "Delivered"];

export default async function PendingShipmentsPage({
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
  const shipmentNo = param(sp, "shipmentNo");
  const department = param(sp, "department");

  const clients = await prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    shipmentStatus: { notIn: CLOSED_STATUSES },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(department ? { department: department as Department } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, por: true, pof: true },
    orderBy: { shipmentDate: "desc" },
    take: 500,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "clientOrgId", label: "Organization", options: clients.map((c) => ({ value: c.id, label: c.name })) },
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
      <h1 className="mb-4 text-lg font-semibold text-text">Pending Shipments</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, clientOrgId, shipmentNo, department }} />

      <SearchableTable
        columns={[
          { key: "organization", label: "Organization" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "date", label: "Date" },
          { key: "status", label: "Status" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "por", label: "Port of Receipt" },
          { key: "pof", label: "Port of Final Destination" },
          { key: "department", label: "Department" },
        ]}
        rows={shipments.map((b): SearchableRow => ({
          key: b.id,
          search: [b.shipmentNo, b.clientOrg.name, b.shipmentStatus].filter(Boolean).join(" "),
          cells: {
            organization: b.clientOrg.name,
            shipmentNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                {b.shipmentNo}
              </Link>
            ),
            date: <span className="text-text-dim">{b.shipmentDate?.toISOString().slice(0, 10) ?? "—"}</span>,
            status: <span className="text-text-dim">{b.shipmentStatus ?? "—"}</span>,
            etd: <span className="text-text-dim">{b.etd?.toISOString().slice(0, 10) ?? "—"}</span>,
            eta: <span className="text-text-dim">{b.eta?.toISOString().slice(0, 10) ?? "—"}</span>,
            por: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
            pof: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
            department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
          },
        }))}
        emptyMessage="No pending shipments match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
