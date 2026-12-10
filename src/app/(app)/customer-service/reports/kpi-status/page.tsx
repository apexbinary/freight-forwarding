import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { BookingKpiModal } from "@/components/customer-service/BookingKpiModal";
import { KPI_MILESTONES } from "@/lib/customerService/kpiMilestones";
import { upsertBookingKpi } from "../../actions";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R10 "KPI Status with Shipment and Job
// details" (`SHIPMENT_JOB_KPI_LIST_STATUS`) — the reference app returned no
// rows for any filter tried, so result columns were never confirmed; this
// reuses the same BookingKpi data as KPI Report (R9), pivoted to one
// selected milestone's Completed/Pending status per shipment (the "KPI
// List" filter's evident purpose) rather than inventing unconfirmed columns.
export default async function KpiStatusPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const department = param(sp, "department");
  const shipmentNo = param(sp, "shipmentNo");
  const jobNo = param(sp, "jobNo");
  const kpiKey = param(sp, "kpiKey") ?? KPI_MILESTONES[0].key;
  const kpiCompleted = param(sp, "kpiCompleted");

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const canEdit = hasPermission(session, "CUSTOMER_SERVICE", "edit");

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true, kpi: true },
    orderBy: { shipmentDate: "desc" },
    take: 500,
  });

  const milestoneLabel = KPI_MILESTONES.find((m) => m.key === kpiKey)?.label ?? kpiKey;

  const filtered = shipments.filter((b) => {
    const raw = (b.kpi as Record<string, unknown> | null)?.[kpiKey] as Date | null | undefined;
    if (kpiCompleted === "COMPLETED") return !!raw;
    if (kpiCompleted === "PENDING") return !raw;
    return true;
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map(
        (d) => ({ value: d, label: d.replaceAll("_", " ") })
      ),
    },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "select", name: "kpiKey", label: "KPI List", options: KPI_MILESTONES.map((m) => ({ value: m.key, label: m.label })) },
    {
      type: "select",
      name: "kpiCompleted",
      label: "KPI Completed",
      options: [
        { value: "COMPLETED", label: "Completed" },
        { value: "PENDING", label: "Pending" },
      ],
    },
  ];

  const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">KPI Status with Shipment and Job details</h1>
      <p className="mb-4 text-sm text-text-dim">Showing status for: {milestoneLabel}</p>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ from, to, branchId, clientOrgId, department, shipmentNo, jobNo, kpiKey, kpiCompleted }}
      />

      <SearchableTable
        columns={[
          { key: "shipmentNo", label: "Shipment No" },
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "department", label: "Department" },
          { key: "shipmentDate", label: "Shipment Date" },
          { key: "milestoneDate", label: milestoneLabel },
          { key: "status", label: "KPI Status" },
          { key: "action", label: "" },
        ]}
        rows={filtered.map((b): SearchableRow => {
          const raw = (b.kpi as Record<string, unknown> | null)?.[kpiKey] as Date | null | undefined;
          const kpiValues: Record<string, string | null> = {};
          for (const m of KPI_MILESTONES) {
            const v = (b.kpi as Record<string, unknown> | null)?.[m.key] as Date | null | undefined;
            kpiValues[m.key] = v ? v.toISOString().slice(0, 10) : null;
          }
          return {
            key: b.id,
            search: [b.shipmentNo, b.jobNo, b.clientOrg.name].filter(Boolean).join(" "),
            cells: {
              shipmentNo: <span className="text-text-dim">{b.shipmentNo}</span>,
              jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
              client: b.clientOrg.name,
              branch: <span className="text-text-dim">{b.branch.name}</span>,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
              milestoneDate: <span className="text-text-dim">{d(raw)}</span>,
              status: <span className="text-text-dim">{raw ? "Completed" : "Pending"}</span>,
              action: canEdit ? (
                <BookingKpiModal
                  action={upsertBookingKpi.bind(null, b.id)}
                  shipmentLabel={b.shipmentNo ?? b.jobNo ?? ""}
                  initialValues={{ ...kpiValues, otherRemarks: b.kpi?.otherRemarks, remarks: b.kpi?.remarks }}
                />
              ) : null,
            },
          };
        })}
        emptyMessage="No shipments match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
