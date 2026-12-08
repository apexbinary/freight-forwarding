import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { ContainerMovementCode, Department, Prisma } from "@/generated/prisma/client";

const DEPARTMENT_OPTIONS = [
  "AIR_EXPORT",
  "AIR_IMPORT",
  "LCL_EXPORT",
  "LCL_IMPORT",
  "SEA_EXPORT_FCL",
  "SEA_IMPORT_FCL",
  "TRANSPORTATION",
].map((d) => ({ value: d, label: d.replaceAll("_", " ") }));

const MOVEMENT_CODES = [
  { value: "EMPTY_DEPOT", label: "MT - Empty Depot" },
  { value: "DELIVERY_LOCATION", label: "CU - Delivery Location" },
  { value: "YARD", label: "YD - Yard" },
  { value: "CONTAINER_TERMINAL", label: "CT - Container Terminal" },
];

function movementCodeLabel(code: string) {
  return MOVEMENT_CODES.find((m) => m.value === code)?.label ?? code;
}

// Confirmed live (fresacloud.com, EXPORT_CONTAINER_MOVEMENT): Date Range is a
// field-selector (Shipment Date / Job Date / ATD-ETD / ATA-ETA / Created
// Date), same reusable pattern as Enquiry Sheet's own Date Range dropdown.
// This clone only models one date per movement (movementDate, set when the
// leg is logged) rather than separate ATD/ATA columns — simplified to anchor
// the range on movementDate directly rather than faking columns that don't
// exist elsewhere in the schema.
export default async function ContainerMovementPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");
  const jobNo = param(sp, "jobNo");
  const containerNo = param(sp, "containerNo");
  const shipmentNo = param(sp, "shipmentNo");
  const pickupCode = param(sp, "pickupCode");
  const deliveryCode = param(sp, "deliveryCode");
  const clientOrgId = param(sp, "clientOrgId");

  const clients = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.ContainerMovementWhereInput = {
    movementDate: { gte: from, lte: to },
    ...(pickupCode ? { pickupCode: pickupCode as ContainerMovementCode } : {}),
    ...(deliveryCode ? { deliveryCode: deliveryCode as ContainerMovementCode } : {}),
    bookingContainer: {
      ...(containerNo ? { containerNo: { contains: containerNo, mode: "insensitive" } } : {}),
      booking: {
        companyId: session.companyId,
        ...(department ? { department: department as Department } : {}),
        ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
        ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
        ...(clientOrgId ? { clientOrgId } : {}),
      },
    },
  };

  const movements = await prisma.containerMovement.findMany({
    where,
    include: { bookingContainer: { include: { booking: { include: { clientOrg: true } } } } },
    orderBy: { movementDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "department", label: "Department", options: DEPARTMENT_OPTIONS },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "containerNo", label: "Container No" },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
    { type: "select", name: "pickupCode", label: "Pickup Code", options: MOVEMENT_CODES },
    { type: "select", name: "deliveryCode", label: "Delivery Code", options: MOVEMENT_CODES },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Export Container Movement</h1>
      <p className="mb-4 text-sm text-text-dim">
        Drayage/trucking leg for each container between a Pickup Code and Delivery Code, logged from the container
        detail page.
      </p>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          department,
          jobNo,
          containerNo,
          shipmentNo,
          pickupCode,
          deliveryCode,
          clientOrgId,
        }}
      />

      <SearchableTable
        columns={[
          { key: "movementDate", label: "Date" },
          { key: "jobNo", label: "Job No" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "containerNo", label: "Container No" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "pickupCode", label: "Pickup Code" },
          { key: "deliveryCode", label: "Delivery Code" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={movements.map((m): SearchableRow => {
          const b = m.bookingContainer.booking;
          return {
            key: m.id,
            search: [b.jobNo, b.shipmentNo, m.bookingContainer.containerNo, b.clientOrg.name].filter(Boolean).join(" "),
            cells: {
              movementDate: <span className="text-text-dim">{m.movementDate.toLocaleDateString()}</span>,
              jobNo: (
                <Link href={`/operations/containers/${m.bookingContainer.id}`} className="text-accent hover:underline">
                  {b.jobNo ?? "—"}
                </Link>
              ),
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              containerNo: <span className="text-text-dim">{m.bookingContainer.containerNo ?? "—"}</span>,
              client: b.clientOrg.name,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              pickupCode: <span className="text-text-dim">{movementCodeLabel(m.pickupCode)}</span>,
              deliveryCode: <span className="text-text-dim">{movementCodeLabel(m.deliveryCode)}</span>,
              remarks: <span className="text-text-dim">{m.remarks ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No container movements match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
