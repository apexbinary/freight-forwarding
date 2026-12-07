import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { DeleteEmployeeButton } from "@/components/hr/DeleteEmployeeButton";
import { deleteEmployee } from "../actions";

// 04-reference-field-inventory.md H1 "Employee Master" list columns:
// Branch, Name, Code, Type, Designation, Department, Birth Date,
// Employment, Gender, Grade, Join Date, Mobile, Status.
export default async function EmployeesPage() {
  const session = await getSession();
  if (!session) return null;

  const employees = await prisma.employee.findMany({
    where: { companyId: session.companyId },
    include: { branch: true },
    orderBy: { employeeCode: "asc" },
  });

  const canCreate = hasPermission(session, "HR", "create");
  const canEdit = hasPermission(session, "HR", "edit");
  const canDelete = hasPermission(session, "HR", "delete");

  const rows: SearchableRow[] = employees.map((e) => ({
    key: e.id,
    search: [e.employeeCode, e.name, e.displayName, e.designation, e.department].filter(Boolean).join(" "),
    cells: {
      branch: e.branch?.name ?? "—",
      name: e.name,
      code: e.employeeCode,
      type: e.employeeType ?? "—",
      designation: e.designation ?? "—",
      department: e.department ?? "—",
      birthDate: e.dateOfBirth?.toISOString().slice(0, 10) ?? "—",
      employment: e.employmentStatus ?? "—",
      gender: e.gender ?? "—",
      grade: e.grade ?? "—",
      joinDate: e.joiningDate?.toISOString().slice(0, 10) ?? "—",
      mobile: e.phone ?? "—",
      status: e.status,
      actions: (
        <span className="flex justify-end gap-3">
          {canEdit && (
            <Link href={`/hr/employees/${e.id}/edit`} className="text-accent hover:underline">
              Edit
            </Link>
          )}
          {canDelete && <DeleteEmployeeButton id={e.id} action={deleteEmployee} />}
        </span>
      ),
    },
  }));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Employees</h1>
        {canCreate && (
          <Link
            href="/hr/employees/new"
            className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
          >
            Create
          </Link>
        )}
      </div>
      <SearchableTable
        columns={[
          { key: "branch", label: "Branch" },
          { key: "name", label: "Name" },
          { key: "code", label: "Code" },
          { key: "type", label: "Type" },
          { key: "designation", label: "Designation" },
          { key: "department", label: "Department" },
          { key: "birthDate", label: "Birth Date" },
          { key: "employment", label: "Employment" },
          { key: "gender", label: "Gender" },
          { key: "grade", label: "Grade" },
          { key: "joinDate", label: "Join Date" },
          { key: "mobile", label: "Mobile" },
          { key: "status", label: "Status" },
          { key: "actions", label: "", align: "right" },
        ]}
        rows={rows}
        emptyMessage="No employees yet."
        searchPlaceholder="Search employees…"
      />
    </div>
  );
}
