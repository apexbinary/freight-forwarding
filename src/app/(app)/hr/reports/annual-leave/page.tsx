import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma, Status } from "@/generated/prisma/client";

// 04-reference-field-inventory.md H5 "Annual Leave Report" — filters
// Branch/Status/Name, 20 confirmed result columns. Last Leave From/Upto,
// Last Duty Resume Date, and Leave History are derived from the employee's
// most recent LeaveRequest rather than stored fields.
export default async function AnnualLeaveReportPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const status = param(sp, "status");
  const employeeId = param(sp, "employeeId");

  const where: Prisma.EmployeeWhereInput = {
    companyId: session.companyId,
    ...(branchId ? { branchId } : {}),
    ...(status ? { status: status as Status } : {}),
    ...(employeeId ? { id: employeeId } : {}),
  };

  const [employees, branches, allEmployees] = await Promise.all([
    prisma.employee.findMany({
      where,
      include: {
        branch: true,
        leaveRequests: { orderBy: { toDate: "desc" } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.employee.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["ACTIVE", "INVALID", "BLOCK"].map((s) => ({ value: s, label: s })),
    },
    { type: "select", name: "employeeId", label: "Name", options: allEmployees.map((e) => ({ value: e.id, label: e.name })) },
  ];

  const rows: SearchableRow[] = employees.map((e) => {
    const lastApproved = e.leaveRequests.find((l) => l.status === "APPROVED");
    const leaveHistory =
      e.leaveRequests.length === 0
        ? "—"
        : `${e.leaveRequests.length} request(s), ${e.leaveRequests.filter((l) => l.status === "APPROVED").length} approved`;

    return {
      key: e.id,
      search: [e.employeeCode, e.name, e.branch?.name, e.department, e.designation].filter(Boolean).join(" "),
      cells: {
        branch: <span className="text-text-dim">{e.branch?.name ?? "—"}</span>,
        code: <span className="text-text-dim">{e.employeeCode}</span>,
        name: e.name,
        status: <span className="text-text-dim">{e.status}</span>,
        department: <span className="text-text-dim">{e.department ?? "—"}</span>,
        designation: <span className="text-text-dim">{e.designation ?? "—"}</span>,
        joiningDate: <span className="text-text-dim">{e.joiningDate ? e.joiningDate.toLocaleDateString() : "—"}</span>,
        allowance: <span className="text-text-dim">{e.allowance?.toString() ?? "—"}</span>,
        basicSalary: <span className="text-text-dim">{e.basicSalary?.toString() ?? "—"}</span>,
        totalSalary: <span className="text-text-dim">{e.totalSalary?.toString() ?? "—"}</span>,
        lastLeaveFrom: <span className="text-text-dim">{lastApproved?.fromDate.toLocaleDateString() ?? "—"}</span>,
        lastLeaveUpto: <span className="text-text-dim">{lastApproved?.toDate.toLocaleDateString() ?? "—"}</span>,
        lastDutyResumeDate: (
          <span className="text-text-dim">{lastApproved?.dateOfReturnToWork?.toLocaleDateString() ?? "—"}</span>
        ),
        leaveSalaryPaidUpto: (
          <span className="text-text-dim">{e.leaveSalaryPaidUpto ? e.leaveSalaryPaidUpto.toLocaleDateString() : "—"}</span>
        ),
        accruedGratuity: <span className="text-text-dim">{e.accruedGratuity?.toString() ?? "—"}</span>,
        accruedLeaveDays: <span className="text-text-dim">{e.accruedLeaveDays ?? "—"}</span>,
        accruedLeaveSalary: <span className="text-text-dim">{e.accruedLeaveSalary?.toString() ?? "—"}</span>,
        mobile: <span className="text-text-dim">{e.phone ?? "—"}</span>,
        remarks: <span className="text-text-dim">{e.remarks ?? "—"}</span>,
        leaveHistory: <span className="text-text-dim">{leaveHistory}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Annual Leave Report</h1>
      <p className="mb-4 text-sm text-text-dim">
        Personal and salary values are reported as-is from the Employee master — no date range here, this is a
        point-in-time employee roster, not a date-scoped list.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ branchId, status, employeeId }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "branch", label: "Branch" },
            { key: "code", label: "Code" },
            { key: "name", label: "Name" },
            { key: "status", label: "Status" },
            { key: "department", label: "Department" },
            { key: "designation", label: "Designation" },
            { key: "joiningDate", label: "Joining Date" },
            { key: "allowance", label: "Allowance", align: "right" },
            { key: "basicSalary", label: "Basic Salary", align: "right" },
            { key: "totalSalary", label: "Total Salary", align: "right" },
            { key: "lastLeaveFrom", label: "Last Leave From" },
            { key: "lastLeaveUpto", label: "Last Leave Upto" },
            { key: "lastDutyResumeDate", label: "Last Duty Resume Date" },
            { key: "leaveSalaryPaidUpto", label: "Leave Salary Paid Upto" },
            { key: "accruedGratuity", label: "Accured Gratuty", align: "right" },
            { key: "accruedLeaveDays", label: "Accrued Leave Days", align: "right" },
            { key: "accruedLeaveSalary", label: "Accrued Leave Salary", align: "right" },
            { key: "mobile", label: "Mobile" },
            { key: "remarks", label: "Remarks" },
            { key: "leaveHistory", label: "Leave History" },
          ]}
          rows={rows}
          emptyMessage="No employees match this filter."
          searchPlaceholder="Refine within these results…"
        />
      </div>
    </div>
  );
}
