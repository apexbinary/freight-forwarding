import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { LeaveRequestForm } from "@/components/hr/LeaveRequestForm";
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
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Employee</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">From</th>
              <th className="px-3 py-2 font-medium">To</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-text-faint">
                  No leave requests yet.
                </td>
              </tr>
            )}
            {requests.map((r) => (
              <tr key={r.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">{r.employee.name}</td>
                <td className="px-3 py-2 text-text-dim">{r.leaveType}</td>
                <td className="px-3 py-2 text-text-dim">{r.fromDate.toLocaleDateString()}</td>
                <td className="px-3 py-2 text-text-dim">{r.toDate.toLocaleDateString()}</td>
                <td className="px-3 py-2 text-text-dim">{r.status}</td>
                <td className="px-3 py-2 text-right">
                  {canEdit && r.status === "PENDING" && (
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
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
