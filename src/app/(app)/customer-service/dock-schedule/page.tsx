import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { DockScheduleModal } from "@/components/customer-service/DockScheduleModal";
import { createDockSchedule } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md "Warehouse Dock Schedule Report" (page
// 693, "Dock Schedule Report") — the reference search returned no data for
// its default range, so result columns weren't confirmed; the column set
// here is built from the confirmed Create dialog's own fields.
export default async function DockSchedulePage({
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
  const vehicleNo = param(sp, "vehicleNo");
  const containerNo = param(sp, "containerNo");

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.DockScheduleWhereInput = {
    companyId: session.companyId,
    date: { gte: from ? new Date(from) : todayStart, lte: to ? new Date(`${to}T23:59:59.999`) : todayEnd },
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(vehicleNo ? { vehicleNo: { contains: vehicleNo, mode: "insensitive" } } : {}),
    ...(containerNo ? { containerNo: { contains: containerNo, mode: "insensitive" } } : {}),
  };

  const schedules = await prisma.dockSchedule.findMany({
    where,
    include: { branch: true, clientOrg: true },
    orderBy: { date: "desc" },
  });

  const canCreate = hasPermission(session, "CUSTOMER_SERVICE", "create");
  const defaultBranch = branches.find((b) => b.name.toUpperCase().includes("MUMBAI")) ?? branches[0];

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "vehicleNo", label: "Vehicle No" },
    { type: "text", name: "containerNo", label: "Container No." },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Warehouse Dock Schedule Report</h1>
        {canCreate && (
          <DockScheduleModal
            action={createDockSchedule}
            branches={branches.map((b) => ({ value: b.id, label: b.name }))}
            clients={clients.map((c) => ({ value: c.id, label: c.name }))}
            defaultBranchId={defaultBranch?.id}
          />
        )}
      </div>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, clientOrgId, vehicleNo, containerNo }} />

      <SearchableTable
        columns={[
          { key: "branch", label: "Branch" },
          { key: "date", label: "Date" },
          { key: "scheduleTime", label: "Schedule Time" },
          { key: "vehicleNo", label: "Vehicle No" },
          { key: "truckType", label: "Truck Type" },
          { key: "containerNo", label: "Container No" },
          { key: "refNo", label: "Ref.No" },
          { key: "client", label: "Client" },
          { key: "allocatedDock", label: "Allocated Dock" },
          { key: "loadingUnloadingType", label: "Loading / Unloading Type" },
          { key: "status", label: "Status" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={schedules.map((s): SearchableRow => ({
          key: s.id,
          search: [s.vehicleNo, s.containerNo, s.refNo, s.clientOrg?.name].filter(Boolean).join(" "),
          cells: {
            branch: <span className="text-text-dim">{s.branch.name}</span>,
            date: <span className="text-text-dim">{s.date.toISOString().slice(0, 10)}</span>,
            scheduleTime: <span className="text-text-dim">{s.scheduleTime ?? "—"}</span>,
            vehicleNo: <span className="text-text-dim">{s.vehicleNo ?? "—"}</span>,
            truckType: <span className="text-text-dim">{s.truckType?.replaceAll("_", " ") ?? "—"}</span>,
            containerNo: <span className="text-text-dim">{s.containerNo ?? "—"}</span>,
            refNo: <span className="text-text-dim">{s.refNo ?? "—"}</span>,
            client: <span className="text-text-dim">{s.clientOrg?.name ?? "—"}</span>,
            allocatedDock: <span className="text-text-dim">{s.allocatedDock ?? "—"}</span>,
            loadingUnloadingType: <span className="text-text-dim">{s.loadingUnloadingType?.replaceAll("_", " ") ?? "—"}</span>,
            status: <span className="text-text-dim">{s.status}</span>,
            remarks: <span className="text-text-dim">{s.remarks ?? "—"}</span>,
          },
        }))}
        emptyMessage="No dock schedules match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
