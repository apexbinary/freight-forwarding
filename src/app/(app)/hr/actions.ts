"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";
import type { LeaveStatus, LeaveType } from "@/generated/prisma/client";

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
  const leaveType = String(formData.get("leaveType") ?? "");
  const fromDate = String(formData.get("fromDate") ?? "");
  const toDate = String(formData.get("toDate") ?? "");
  if (!employeeId || !leaveType || !fromDate || !toDate) {
    return { error: "Employee, leave type, and dates are required." };
  }

  const request = await prisma.leaveRequest.create({
    data: {
      companyId: session.companyId,
      employeeId,
      leaveType: leaveType as LeaveType,
      fromDate: new Date(fromDate),
      toDate: new Date(toDate),
      reason: String(formData.get("reason") ?? "") || null,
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
  if (status !== "APPROVED" && status !== "REJECTED") return;

  await prisma.leaveRequest.update({
    where: { id },
    data: { status, decidedById: session.userId, decidedAt: new Date() },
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
