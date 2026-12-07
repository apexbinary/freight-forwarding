import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { EmployeeForm } from "@/components/hr/EmployeeForm";
import { createEmployee } from "../../actions";

export default async function NewEmployeePage() {
  const session = await getSession();
  if (!session) return null;

  const [branches, existingEmployees] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.employee.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Create Employee</h1>
      <EmployeeForm
        action={createEmployee}
        branches={branches.map((b) => ({ value: b.id, label: b.name }))}
        departmentHeadOptions={existingEmployees.map((e) => ({ value: e.id, label: e.name }))}
      />
    </div>
  );
}
