"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";
import { Prisma, type EmployeeDocumentType, type BankAccountType, type LeaveStatus, type LeaveType, type Status } from "@/generated/prisma/client";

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

function optionalDecimal(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : new Prisma.Decimal(v);
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

async function saveEmployeeDocumentFile(employeeId: string, docId: string, file: File) {
  const safeOriginalName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
  const storedName = `${randomUUID()}-${safeOriginalName}`;
  const dir = path.join(process.cwd(), "public", "uploads", "EmployeeDocument", employeeId, docId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, storedName), Buffer.from(await file.arrayBuffer()));
  return `/uploads/EmployeeDocument/${employeeId}/${docId}/${storedName}`;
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

export async function updateLeaveRequest(id: string, _prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "HR", "edit");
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

  await prisma.leaveRequest.update({
    where: { id },
    data: {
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
    entityId: id,
    action: "UPDATE",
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

export async function createSalaryPayment(_prev: { error?: string } | undefined, formData: FormData) {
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
  const salaryDateRaw = String(formData.get("salaryDate") ?? "");
  const salaryMonthRaw = String(formData.get("salaryMonth") ?? ""); // "YYYY-MM"
  const workingDays = optionalInt(formData, "workingDays");
  const drCr = String(formData.get("drCr") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  const amountRaw = String(formData.get("amount") ?? "").trim();
  if (!employeeId || !branchId || !salaryDateRaw || !salaryMonthRaw || !workingDays || !drCr || !currencyId || !amountRaw) {
    return { error: "Employee, Branch, Salary Date, Salary Month, No of Working Day, Dr/Cr, Currency, and FCY Salary Amount are required." };
  }

  const salaryDate = new Date(salaryDateRaw);
  const month = new Date(`${salaryMonthRaw}-01T00:00:00.000Z`);
  const amount = new Prisma.Decimal(amountRaw);

  await prisma.salaryPayment.upsert({
    where: { employeeId_month: { employeeId, month } },
    create: {
      companyId: session.companyId,
      employeeId,
      branchId,
      month,
      amount,
      salaryDate,
      workingDays,
      drCr,
      currencyId,
      clDays: optionalInt(formData, "clDays"),
      plDays: optionalInt(formData, "plDays"),
      slDays: optionalInt(formData, "slDays"),
      paymentType: optionalString(formData, "paymentType"),
      remarks: optionalString(formData, "remarks"),
    },
    update: {
      branchId,
      amount,
      salaryDate,
      workingDays,
      drCr,
      currencyId,
      clDays: optionalInt(formData, "clDays"),
      plDays: optionalInt(formData, "plDays"),
      slDays: optionalInt(formData, "slDays"),
      paymentType: optionalString(formData, "paymentType"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalaryPayment",
    entityId: employeeId,
    action: "CREATE",
    changedById: session.userId,
    remarks: `Payroll created for ${salaryMonthRaw}`,
  });

  revalidatePath("/hr/payroll");
}

export async function updateSalaryPayment(id: string, _prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "HR", "edit");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const employeeId = String(formData.get("employeeId") ?? "");
  const branchId = String(formData.get("branchId") ?? "");
  const salaryDateRaw = String(formData.get("salaryDate") ?? "");
  const salaryMonthRaw = String(formData.get("salaryMonth") ?? ""); // "YYYY-MM"
  const workingDays = optionalInt(formData, "workingDays");
  const drCr = String(formData.get("drCr") ?? "");
  const currencyId = String(formData.get("currencyId") ?? "");
  const amountRaw = String(formData.get("amount") ?? "").trim();
  if (!employeeId || !branchId || !salaryDateRaw || !salaryMonthRaw || !workingDays || !drCr || !currencyId || !amountRaw) {
    return { error: "Employee, Branch, Salary Date, Salary Month, No of Working Day, Dr/Cr, Currency, and FCY Salary Amount are required." };
  }

  const salaryDate = new Date(salaryDateRaw);
  const month = new Date(`${salaryMonthRaw}-01T00:00:00.000Z`);
  const amount = new Prisma.Decimal(amountRaw);

  try {
    await prisma.salaryPayment.update({
      where: { id },
      data: {
        employeeId,
        branchId,
        month,
        amount,
        salaryDate,
        workingDays,
        drCr,
        currencyId,
        clDays: optionalInt(formData, "clDays"),
        plDays: optionalInt(formData, "plDays"),
        slDays: optionalInt(formData, "slDays"),
        paymentType: optionalString(formData, "paymentType"),
        remarks: optionalString(formData, "remarks"),
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { error: "A payroll record already exists for this employee and month." };
    }
    throw err;
  }

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalaryPayment",
    entityId: id,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/hr/payroll");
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

// Employee detail page's 6 child-record tabs (Education/Address/Documents/
// Experience/Account/Bank) — field sets supplied by the user, each a real
// one-to-many child table managed only from the employee detail page, same
// split as Organization's Addresses/Contacts/Accounts tabs.

export async function addEmployeeEducation(employeeId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  await prisma.employeeEducation.create({
    data: {
      employeeId,
      course: optionalString(formData, "course"),
      institute: optionalString(formData, "institute"),
      passedOutYear: optionalInt(formData, "passedOutYear"),
      completionStatus: optionalString(formData, "completionStatus"),
      percentage: optionalDecimal(formData, "percentage"),
      courseDescription: optionalString(formData, "courseDescription"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  revalidatePath(`/hr/employees/${employeeId}`);
}

export async function addEmployeeAddress(employeeId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  await prisma.employeeAddress.create({
    data: {
      employeeId,
      buildingName: optionalString(formData, "buildingName"),
      doorNo: optionalString(formData, "doorNo"),
      street: optionalString(formData, "street"),
      territoryArea: optionalString(formData, "territoryArea"),
      city: optionalString(formData, "city"),
      zoneState: optionalString(formData, "zoneState"),
      zipPostal: optionalString(formData, "zipPostal"),
      country: optionalString(formData, "country"),
      mobile: optionalString(formData, "mobile"),
      phone: optionalString(formData, "phone"),
      latitude: optionalDecimal(formData, "latitude"),
      longitude: optionalDecimal(formData, "longitude"),
      email: optionalString(formData, "email"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  revalidatePath(`/hr/employees/${employeeId}`);
}

export async function addEmployeeDocument(employeeId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  const type = String(formData.get("type") ?? "") as EmployeeDocumentType;
  if (!type) return;

  const doc = await prisma.employeeDocument.create({
    data: {
      employeeId,
      type,
      code: optionalString(formData, "code"),
      name: optionalString(formData, "name"),
      documentNo: optionalString(formData, "documentNo"),
      date: optionalDate(formData, "date"),
      authorityName: optionalString(formData, "authorityName"),
      placeOfIssue: optionalString(formData, "placeOfIssue"),
      dateOfIssue: optionalDate(formData, "dateOfIssue"),
      dateOfExpiry: optionalDate(formData, "dateOfExpiry"),
      receivedDate: optionalDate(formData, "receivedDate"),
      sentDate: optionalDate(formData, "sentDate"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  const imageFile = formData.get("imageUpload");
  const documentFile = formData.get("documentUpload");
  const update: { imageUrl?: string; documentUrl?: string } = {};
  if (imageFile instanceof File && imageFile.size > 0 && imageFile.size <= MAX_UPLOAD_BYTES) {
    update.imageUrl = await saveEmployeeDocumentFile(employeeId, doc.id, imageFile);
  }
  if (documentFile instanceof File && documentFile.size > 0 && documentFile.size <= MAX_UPLOAD_BYTES) {
    update.documentUrl = await saveEmployeeDocumentFile(employeeId, doc.id, documentFile);
  }
  if (Object.keys(update).length > 0) {
    await prisma.employeeDocument.update({ where: { id: doc.id }, data: update });
  }

  revalidatePath(`/hr/employees/${employeeId}`);
}

export async function addEmployeeExperience(employeeId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  await prisma.employeeExperience.create({
    data: {
      employeeId,
      companyName: optionalString(formData, "companyName"),
      designation: optionalString(formData, "designation"),
      department: optionalString(formData, "department"),
      fromDate: optionalDate(formData, "fromDate"),
      toDate: optionalDate(formData, "toDate"),
      natureOfJob: optionalString(formData, "natureOfJob"),
      reasonForRelieving: optionalString(formData, "reasonForRelieving"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  revalidatePath(`/hr/employees/${employeeId}`);
}

export async function addEmployeeAccount(employeeId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  await prisma.employeeAccount.create({
    data: {
      employeeId,
      coaCode: optionalString(formData, "coaCode"),
      currencyId: optionalString(formData, "currencyId"),
      remarks: optionalString(formData, "remarks"),
      status: (String(formData.get("status") ?? "ACTIVE") as Status),
      createdById: session.userId,
      updatedById: session.userId,
    },
  });

  revalidatePath(`/hr/employees/${employeeId}`);
}

export async function addEmployeeBank(employeeId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "HR", "edit");

  await prisma.employeeBank.create({
    data: {
      employeeId,
      bankName: optionalString(formData, "bankName"),
      bankBranch: optionalString(formData, "bankBranch"),
      address1: optionalString(formData, "address1"),
      address2: optionalString(formData, "address2"),
      chequeAccountHolderName: optionalString(formData, "chequeAccountHolderName"),
      accountHolderFullName: optionalString(formData, "accountHolderFullName"),
      accountNo: optionalString(formData, "accountNo"),
      accountType: (optionalString(formData, "accountType") as BankAccountType | null) ?? undefined,
      virtualAccount: formData.get("virtualAccount") === "true",
      currencyId: optionalString(formData, "currencyId"),
      swiftCode: optionalString(formData, "swiftCode"),
      ifscCode: optionalString(formData, "ifscCode"),
      ibanCode: optionalString(formData, "ibanCode"),
      country: optionalString(formData, "country"),
      status: (String(formData.get("status") ?? "ACTIVE") as Status),
      remarks: optionalString(formData, "remarks"),
    },
  });

  revalidatePath(`/hr/employees/${employeeId}`);
}
