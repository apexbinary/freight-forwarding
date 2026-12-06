import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { LeaveRequestForm } from "@/components/hr/LeaveRequestForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { createLeaveRequest, decideLeaveRequest } from "../actions";

export default async function LeaveRequestsPage() {
  const session = await getSession();
  if (!session) return null;

  const [requests, employees] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: { companyId: session.companyId },
      include: { employee: true, decidedBy: true },
      orderBy: { appliedAt: "desc" },
    }),
    prisma.employee.findMany({ where: { companyId: session.companyId, status: "ACTIVE" }, orderBy: { name: "asc" } }),
  ]);

  const canEdit = hasPermission(session, "HR", "edit");

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Leave Requests</h1>
      <LeaveRequestForm
        action={createLeaveRequest}
        employees={employees.map((e) => ({ value: e.id, label: e.name }))}
      />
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
        emptyMessage="No leave requests yet."
        searchPlaceholder="Search by employee, type, status…"
      />
    </div>
  );
}
