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

// 04-reference-field-inventory.md R9 "KPI Report for Shipment and Job"
// (`KPI_REPORTFORMAT`) — 8 base columns + the 23 confirmed milestone
// checkpoints (33 total). The reference app's own fields for *setting* a
// milestone were never shown (only the result grid was confirmed) — an
// Edit KPI action is added here so the data has somewhere to come from in
// this clone, consistent with how other report-only screens elsewhere
// still need a real write path.
export default async function KpiReportPage({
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
  const hblNo = param(sp, "hblNo");
  const jobNo = param(sp, "jobNo");

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const canEdit = hasPermission(session, "CUSTOMER_SERVICE", "edit");

  const shipments = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true, kpi: true },
    orderBy: { shipmentDate: "desc" },
    take: 300,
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
    { type: "text", name: "hblNo", label: "HBL / HAWB No." },
    { type: "text", name: "jobNo", label: "Job No." },
  ];

  const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">KPI Report for Shipment and Job</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, branchId, clientOrgId, department, shipmentNo, hblNo, jobNo }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "branch", label: "Branch" },
            { key: "department", label: "Department" },
            { key: "client", label: "Client" },
            { key: "shipmentNo", label: "Shipment No" },
            { key: "shipmentDate", label: "Shipment Date" },
            { key: "blNo", label: "B/L No" },
            { key: "jobNo", label: "Job No" },
            { key: "jobDate", label: "Job Date" },
            ...KPI_MILESTONES.map((m) => ({ key: m.key, label: m.label })),
            { key: "action", label: "" },
          ]}
          rows={shipments.map((b): SearchableRow => {
            const kpiValues: Record<string, string | null> = {};
            for (const m of KPI_MILESTONES) {
              const raw = (b.kpi as Record<string, unknown> | null)?.[m.key] as Date | null | undefined;
              kpiValues[m.key] = raw ? raw.toISOString().slice(0, 10) : null;
            }
            return {
              key: b.id,
              search: [b.shipmentNo, b.jobNo, b.clientOrg.name].filter(Boolean).join(" "),
              cells: {
                branch: <span className="text-text-dim">{b.branch.name}</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                client: b.clientOrg.name,
                shipmentNo: <span className="text-text-dim">{b.shipmentNo}</span>,
                shipmentDate: <span className="text-text-dim">{d(b.shipmentDate)}</span>,
                blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
                jobDate: <span className="text-text-dim">{d(b.jobDate)}</span>,
                ...Object.fromEntries(
                  KPI_MILESTONES.map((m) => [m.key, <span key={m.key} className="text-text-dim">{kpiValues[m.key] ?? "—"}</span>])
                ),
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
    </div>
  );
}
