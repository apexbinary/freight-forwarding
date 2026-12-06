import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { LeaveRequestForm } from "@/components/hr/LeaveRequestForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { createLeaveRequest, decideLeaveRequest } from "../actions";
import type { LeaveStatus, LeaveType, Prisma } from "@/generated/prisma/client";

export default async function LeaveRequestsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const employeeId = param(sp, "employeeId");
  const leaveType = param(sp, "leaveType");
  const status = param(sp, "status");

  const where: Prisma.LeaveRequestWhereInput = {
    companyId: session.companyId,
    ...(employeeId ? { employeeId } : {}),
    ...(leaveType ? { leaveType: leaveType as LeaveType } : {}),
    ...(status ? { status: status as LeaveStatus } : {}),
  };

  const [requests, employees] = await Promise.all([
    prisma.leaveRequest.findMany({
      where,
      include: { employee: true, decidedBy: true },
      orderBy: { appliedAt: "desc" },
    }),
    prisma.employee.findMany({ where: { companyId: session.companyId, status: "ACTIVE" }, orderBy: { name: "asc" } }),
  ]);

  const canEdit = hasPermission(session, "HR", "edit");

  const fields: FilterFieldDef[] = [
    { type: "select", name: "employeeId", label: "Employee", options: employees.map((e) => ({ value: e.id, label: e.name })) },
    {
      type: "select",
      name: "leaveType",
      label: "Leave Type",
      options: ["CASUAL", "SICK", "EARNED", "UNPAID"].map((t) => ({ value: t, label: t })),
    },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["PENDING", "APPROVED", "REJECTED"].map((s) => ({ value: s, label: s })),
    },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Leave Requests</h1>
      <p className="mb-4 text-sm text-text-dim">
        No date range here — pending requests should stay visible regardless of when they were applied for.
      </p>
      <LeaveRequestForm
        action={createLeaveRequest}
        employees={employees.map((e) => ({ value: e.id, label: e.name }))}
      />

      <FilterPanel showDateRange={false} fields={fields} values={{ employeeId, leaveType, status }} />

      <SearchableTable
        columns={[
          { key: "employee", label: "Employee" },
          { key: "type", label: "Type" },
          { key: "from", label: "From" },
          { key: "to", label: "To" },
          { key: "status", label: "Status" },
          { key: "action", label: "", align: "right" },
        ]}
        rows={requests.map((r): SearchableRow => ({
          key: r.id,
          search: [r.employee.name, r.leaveType, r.status].filter(Boolean).join(" "),
          cells: {
            employee: r.employee.name,
            type: <span className="text-text-dim">{r.leaveType}</span>,
            from: <span className="text-text-dim">{r.fromDate.toLocaleDateString()}</span>,
            to: <span className="text-text-dim">{r.toDate.toLocaleDateString()}</span>,
            status: <span className="text-text-dim">{r.status}</span>,
            action:
              canEdit && r.status === "PENDING" ? (
                <>
                  <form action={decideLeaveRequest.bind(null, r.id)} className="inline">
                    <input type="hidden" name="status" value="APPROVED" />
                    <button type="submit" className="mr-3 text-accent hover:underline">
                      Approve
                    </button>
                  </form>
                  <form action={decideLeaveRequest.bind(null, r.id)} className="inline">
                    <input type="hidden" name="status" value="REJECTED" />
                    <button type="submit" className="text-danger hover:underline">
                      Reject
                    </button>
                  </form>
                </>
              ) : (
                ""
              ),
          },
        }))}
        emptyMessage="No leave requests match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
