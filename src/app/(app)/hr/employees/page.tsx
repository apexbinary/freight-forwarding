import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { DeleteEmployeeButton } from "@/components/hr/DeleteEmployeeButton";
import { EmployeeFormModal } from "@/components/hr/EmployeeFormModal";
import { deleteEmployee, createEmployee, updateEmployee } from "../actions";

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

  const [branches, allEmployees] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.employee.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);
  const branchOptions = branches.map((b) => ({ value: b.id, label: b.name }));

  const rows: SearchableRow[] = employees.map((e) => ({
    key: e.id,
    search: [e.employeeCode, e.name, e.displayName, e.designation, e.department].filter(Boolean).join(" "),
    cells: {
      branch: e.branch?.name ?? "—",
      name: (
        <Link href={`/hr/employees/${e.id}`} className="text-accent hover:underline">
          {e.name}
        </Link>
      ),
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
            <EmployeeFormModal
              mode="edit"
              action={updateEmployee.bind(null, e.id)}
              triggerLabel="Edit"
              triggerClassName="text-accent hover:underline"
              editingCode
              branches={branchOptions}
              departmentHeadOptions={allEmployees.filter((o) => o.id !== e.id).map((o) => ({ value: o.id, label: o.name }))}
              initialValues={{
                employeeCode: e.employeeCode,
                name: e.name,
                branchId: e.branchId,
                status: e.status,
                displayName: e.displayName,
                employeeType: e.employeeType,
                employmentStatus: e.employmentStatus,
                designation: e.designation,
                department: e.department,
                departmentHeadId: e.departmentHeadId,

                firstName: e.firstName,
                middleName: e.middleName,
                lastName: e.lastName,
                dateOfBirth: e.dateOfBirth?.toISOString().slice(0, 10),
                email: e.email,
                phone: e.phone,
                phoneNo: e.phoneNo,
                personalWebsite: e.personalWebsite,
                gender: e.gender,
                maritalStatus: e.maritalStatus,
                nationality: e.nationality,

                annualLeaveDays: e.annualLeaveDays ?? "",
                casualLeaveDays: e.casualLeaveDays ?? "",
                emergencyLeaveDays: e.emergencyLeaveDays ?? "",
                sickLeaveDays: e.sickLeaveDays ?? "",
                otherLeaveDays: e.otherLeaveDays ?? "",

                officeMobileNo: e.officeMobileNo,
                officePhoneNo: e.officePhoneNo,
                officeEmailId: e.officeEmailId,
                joiningDate: e.joiningDate?.toISOString().slice(0, 10),
                grade: e.grade,
                molId: e.molId,
                bankRoutingCode: e.bankRoutingCode,
                ibanNo: e.ibanNo,
                uanNo: e.uanNo,
                panNo: e.panNo,
                bankName: e.bankName,
                bankAccountName: e.bankAccountName,
                remarks: e.remarks,
              }}
            />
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
          <EmployeeFormModal
            mode="create"
            action={createEmployee}
            triggerLabel="Create"
            triggerClassName="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
            branches={branchOptions}
            departmentHeadOptions={allEmployees.map((o) => ({ value: o.id, label: o.name }))}
          />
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
