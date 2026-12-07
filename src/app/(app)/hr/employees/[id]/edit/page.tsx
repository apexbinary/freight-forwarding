import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { EmployeeForm } from "@/components/hr/EmployeeForm";
import { updateEmployee } from "../../../actions";

export default async function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) notFound();

  const employee = await prisma.employee.findFirst({ where: { id, companyId: session.companyId } });
  if (!employee) notFound();

  const [branches, otherEmployees] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.employee.findMany({
      where: { companyId: session.companyId, id: { not: id } },
      orderBy: { name: "asc" },
    }),
  ]);

  const boundAction = updateEmployee.bind(null, id);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Edit Employee — {employee.employeeCode}</h1>
      <EmployeeForm
        action={boundAction}
        editingCode
        branches={branches.map((b) => ({ value: b.id, label: b.name }))}
        departmentHeadOptions={otherEmployees.map((e) => ({ value: e.id, label: e.name }))}
        initialValues={{
          employeeCode: employee.employeeCode,
          name: employee.name,
          branchId: employee.branchId,
          status: employee.status,
          displayName: employee.displayName,
          employeeType: employee.employeeType,
          employmentStatus: employee.employmentStatus,
          designation: employee.designation,
          department: employee.department,
          departmentHeadId: employee.departmentHeadId,

          firstName: employee.firstName,
          middleName: employee.middleName,
          lastName: employee.lastName,
          dateOfBirth: employee.dateOfBirth?.toISOString().slice(0, 10),
          email: employee.email,
          phone: employee.phone,
          phoneNo: employee.phoneNo,
          personalWebsite: employee.personalWebsite,
          gender: employee.gender,
          maritalStatus: employee.maritalStatus,
          nationality: employee.nationality,

          annualLeaveDays: employee.annualLeaveDays ?? "",
          casualLeaveDays: employee.casualLeaveDays ?? "",
          emergencyLeaveDays: employee.emergencyLeaveDays ?? "",
          sickLeaveDays: employee.sickLeaveDays ?? "",
          otherLeaveDays: employee.otherLeaveDays ?? "",

          officeMobileNo: employee.officeMobileNo,
          officePhoneNo: employee.officePhoneNo,
          officeEmailId: employee.officeEmailId,
          joiningDate: employee.joiningDate?.toISOString().slice(0, 10),
          grade: employee.grade,
          molId: employee.molId,
          bankRoutingCode: employee.bankRoutingCode,
          ibanNo: employee.ibanNo,
          uanNo: employee.uanNo,
          panNo: employee.panNo,
          bankName: employee.bankName,
          bankAccountName: employee.bankAccountName,
          remarks: employee.remarks,
        }}
      />
    </div>
  );
}
