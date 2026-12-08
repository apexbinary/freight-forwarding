"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";
import type { LeaveStatus, LeaveType, Status } from "@/generated/prisma/client";

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

function optionalInt(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : Number.parseInt(v, 10);
}

function optionalDate(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : new Date(v);
}

function employeeData(formData: FormData) {
  return {
    name: String(formData.get("name") ?? "").trim(),
    branchId: optionalString(formData, "branchId"),
    status: (String(formData.get("status") ?? "ACTIVE") as Status),
    displayName: optionalString(formData, "displayName"),
    employeeType: optionalString(formData, "employeeType"),
    employmentStatus: optionalString(formData, "employmentStatus"),
    designation: optionalString(formData, "designation"),
    department: optionalString(formData, "department"),
    departmentHeadId: optionalString(formData, "departmentHeadId"),

    firstName: optionalString(formData, "firstName"),
    middleName: optionalString(formData, "middleName"),
    lastName: optionalString(formData, "lastName"),
    dateOfBirth: optionalDate(formData, "dateOfBirth"),
    email: optionalString(formData, "email"),
    phone: optionalString(formData, "phone"),
    phoneNo: optionalString(formData, "phoneNo"),
    personalWebsite: optionalString(formData, "personalWebsite"),
    gender: optionalString(formData, "gender"),
    maritalStatus: optionalString(formData, "maritalStatus"),
    nationality: optionalString(formData, "nationality"),

    annualLeaveDays: optionalInt(formData, "annualLeaveDays"),
    casualLeaveDays: optionalInt(formData, "casualLeaveDays"),
    emergencyLeaveDays: optionalInt(formData, "emergencyLeaveDays"),
    sickLeaveDays: optionalInt(formData, "sickLeaveDays"),
    otherLeaveDays: optionalInt(formData, "otherLeaveDays"),

    officeMobileNo: optionalString(formData, "officeMobileNo"),
    officePhoneNo: optionalString(formData, "officePhoneNo"),
    officeEmailId: optionalString(formData, "officeEmailId"),
    joiningDate: optionalDate(formData, "joiningDate"),
    grade: optionalString(formData, "grade"),
    molId: optionalString(formData, "molId"),
    bankRoutingCode: optionalString(formData, "bankRoutingCode"),
    ibanNo: optionalString(formData, "ibanNo"),
    uanNo: optionalString(formData, "uanNo"),
    panNo: optionalString(formData, "panNo"),
    bankName: optionalString(formData, "bankName"),
    bankAccountName: optionalString(formData, "bankAccountName"),
    remarks: optionalString(formData, "remarks"),
  };
}

export async function createEmployee(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "HR", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const employeeCode = String(formData.get("employeeCode") ?? "").trim();
  const data = employeeData(formData);
  if (!employeeCode) return { error: "Code is required." };
  if (!data.name) return { error: "Name is required." };
  if (!data.displayName) return { error: "Display Name is required." };
  if (!data.employeeType) return { error: "Employee Type is required." };

  let employee;
  try {
    employee = await prisma.employee.create({ data: { companyId: session.companyId, employeeCode, ...data } });
  } catch {
    return { error: "Could not create employee. Code may already be in use." };
  }

  await recordAudit({
    companyId: session.companyId,
    entityType: "Employee",
    entityId: employee.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/hr/employees");
  redirect("/hr/employees");
}

export async function updateEmployee(id: string, _prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "HR", "edit");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const data = employeeData(formData);
  if (!data.name) return { error: "Name is required." };
  if (!data.displayName) return { error: "Display Name is required." };
  if (!data.employeeType) return { error: "Employee Type is required." };

  await prisma.employee.update({ where: { id }, data });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Employee",
    entityId: id,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/hr/employees");
  redirect("/hr/employees");
}

export async function deleteEmployee(id: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "delete");

  await prisma.employee.delete({ where: { id } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Employee",
    entityId: id,
    action: "DELETE",
    changedById: session.userId,
  });

  revalidatePath("/hr/employees");
}

export async function createLeaveRequest(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "HR", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const employeeId = String(formData.get("employeeId") ?? "");
  const branchId = String(formData.get("branchId") ?? "");
  const leaveType = String(formData.get("leaveType") ?? "");
  const fromDate = String(formData.get("fromDate") ?? "");
  const toDate = String(formData.get("toDate") ?? "");
  if (!employeeId || !branchId || !leaveType || !fromDate || !toDate) {
    return { error: "Employee, branch, leave type, and dates are required." };
  }

  const from = new Date(fromDate);
  const to = new Date(toDate);
  const noOfDays = optionalInt(formData, "noOfDays") ?? Math.round((to.getTime() - from.getTime()) / 86400000) + 1;

  const request = await prisma.leaveRequest.create({
    data: {
      companyId: session.companyId,
      employeeId,
      branchId,
      leaveType: leaveType as LeaveType,
      fromDate: from,
      toDate: to,
      noOfDays,
      dateOfReturnToWork: optionalDate(formData, "dateOfReturnToWork"),
      departmentHeadId: optionalString(formData, "departmentHeadId"),
      status: (String(formData.get("leaveStatus") ?? "PENDING") as LeaveStatus),
      salaryAdvanceRequired: formData.get("salaryAdvanceRequired") === "true",
      contactDetail: optionalString(formData, "contactDetail"),
      clAvailableDays: optionalInt(formData, "clAvailableDays"),
      annualAvailableDays: optionalInt(formData, "annualAvailableDays"),
      reason: optionalString(formData, "reason"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "LeaveRequest",
    entityId: request.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/hr/leave-requests");
}

export async function decideLeaveRequest(id: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  const status = String(formData.get("status") ?? "") as LeaveStatus;
  if (status !== "APPROVED" && status !== "REJECTED" && status !== "CANCELLED") return;

  let approvalFields: { leaveApprovedFrom?: Date; leaveApprovedTo?: Date; balanceLeaveEntitlement?: number } = {};
  if (status === "APPROVED") {
    const existing = await prisma.leaveRequest.findUnique({ where: { id } });
    if (existing) {
      approvalFields = {
        leaveApprovedFrom: existing.fromDate,
        leaveApprovedTo: existing.toDate,
        balanceLeaveEntitlement:
          (existing.clAvailableDays ?? 0) + (existing.annualAvailableDays ?? 0) - (existing.noOfDays ?? 0),
      };
    }
  }

  await prisma.leaveRequest.update({
    where: { id },
    data: { status, decidedById: session.userId, decidedAt: new Date(), ...approvalFields },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "LeaveRequest",
    entityId: id,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Status -> ${status}`,
  });

  revalidatePath("/hr/leave-requests");
}

export async function generatePayroll(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "HR", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const monthRaw = String(formData.get("month") ?? ""); // "YYYY-MM"
  if (!monthRaw) return { error: "Month is required." };
  const month = new Date(`${monthRaw}-01T00:00:00.000Z`);

  const employees = await prisma.employee.findMany({
    where: { companyId: session.companyId, status: "ACTIVE", monthlySalary: { not: null } },
  });

  let created = 0;
  for (const emp of employees) {
    const existing = await prisma.salaryPayment.findUnique({
      where: { employeeId_month: { employeeId: emp.id, month } },
    });
    if (existing) continue;
    await prisma.salaryPayment.create({
      data: { companyId: session.companyId, employeeId: emp.id, month, amount: emp.monthlySalary! },
    });
    created++;
  }

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalaryPayment",
    entityId: monthRaw,
    action: "CREATE",
    changedById: session.userId,
    remarks: `Generated payroll for ${monthRaw}: ${created} payment(s)`,
  });

  revalidatePath("/hr/payroll");
}

// 04-reference-field-inventory.md H4 "Salary Ledger Upload" step-1 fields.
// Same paste-box convention as Container No./Transport/Truck-Position
// uploads — one row per employee: employeeCode,earnings,deductions.
export async function uploadSalaryLedger(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "HR", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const salaryDateRaw = String(formData.get("salaryDate") ?? "");
  if (!salaryDateRaw) return { error: "Salary Date is required." };
  const salaryDate = new Date(salaryDateRaw);
  const month = new Date(salaryDate.getFullYear(), salaryDate.getMonth(), 1);

  const period = optionalString(formData, "period");
  const exRateRaw = String(formData.get("exRate") ?? "1").trim();
  const exRate = exRateRaw === "" ? 1 : Number(exRateRaw);
  const category = optionalString(formData, "category") ?? "GENERAL";
  const divisionId = optionalString(formData, "divisionId");
  const narration = optionalString(formData, "narration");
  const remarks = optionalString(formData, "remarks");

  const inr = await prisma.currency.findFirst({ where: { code: "INR" } });

  const rowsRaw = String(formData.get("rows") ?? "")
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean);
  if (rowsRaw.length === 0) return { error: "At least one row is required." };

  let created = 0;
  let skipped = 0;
  for (const line of rowsRaw) {
    const [employeeCode, earningsRaw, deductionsRaw] = line.split(",").map((v) => v.trim());
    if (!employeeCode) {
      skipped++;
      continue;
    }
    const employee = await prisma.employee.findFirst({ where: { companyId: session.companyId, employeeCode } });
    if (!employee) {
      skipped++;
      continue;
    }
    const earnings = earningsRaw ? Number(earningsRaw) : 0;
    const deductions = deductionsRaw ? Number(deductionsRaw) : 0;
    const amount = earnings - deductions;

    await prisma.salaryPayment.upsert({
      where: { employeeId_month: { employeeId: employee.id, month } },
      create: {
        companyId: session.companyId,
        employeeId: employee.id,
        month,
        amount,
        salaryDate,
        earnings,
        deductions,
        currencyId: inr?.id,
        period,
        exRate,
        category,
        divisionId,
        narration,
        remarks,
      },
      update: {
        amount,
        salaryDate,
        earnings,
        deductions,
        currencyId: inr?.id,
        period,
        exRate,
        category,
        divisionId,
        narration,
        remarks,
      },
    });
    created++;
  }

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalaryPayment",
    entityId: salaryDateRaw,
    action: "CREATE",
    changedById: session.userId,
    remarks: `Salary ledger upload: ${created} row(s) applied, ${skipped} skipped`,
  });

  revalidatePath("/hr/salary-upload");
  revalidatePath("/hr/payroll");
  return { error: skipped > 0 ? `${created} applied, ${skipped} row(s) skipped (employee code not found).` : undefined };
}

export async function markSalaryPaid(id: string) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  await prisma.salaryPayment.update({
    where: { id },
    data: { status: "PAID", paidDate: new Date() },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalaryPayment",
    entityId: id,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: "Marked paid",
  });

  revalidatePath("/hr/payroll");
}
