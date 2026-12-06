"use server";

import { revalidatePath } from "next/cache";
import { Prisma, type Department } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";
import type { MutateResult } from "@/lib/masters/mutate";

const MODULE_CODE = "SALES";

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

function requiredString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

function optionalDecimal(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : new Prisma.Decimal(v);
}

function optionalInt(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : Number.parseInt(v, 10);
}

function optionalDate(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : new Date(v);
}

function parseList(formData: FormData, name: string): string[] {
  return String(formData.get(name) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function checkPermission(action: "create" | "edit" | "delete"): Promise<
  { ok: true; session: NonNullable<Awaited<ReturnType<typeof getSession>>> } | { ok: false; error: string }
> {
  const session = await getSession();
  if (!session) return { ok: false, error: "UNAUTHENTICATED" };
  try {
    requirePermission(session, MODULE_CODE, action);
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { ok: false, error: err.message };
    throw err;
  }
  return { ok: true, session };
}

// ---------------------------------------------------------------------------
// Call Sheet (04 "Create forms" > Sales Call Sheet)
// ---------------------------------------------------------------------------

export async function createCallSheet(formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("create");
  if (!check.ok) return check;
  const { session } = check;

  const salesPersonId = requiredString(formData, "salesPersonId");
  const activity = requiredString(formData, "activity");
  const salesPersonRemarks = requiredString(formData, "salesPersonRemarks");
  if (!salesPersonId) return { ok: false, error: "Sales Person is required." };
  if (!activity) return { ok: false, error: "Activity is required." };
  if (!salesPersonRemarks) return { ok: false, error: "Sales Person Remarks is required." };

  const created = await prisma.salesCallSheet.create({
    data: {
      companyId: session.companyId,
      createdById: session.userId,
      salesPersonId,
      activity,
      salesPersonRemarks,
      clientOrgId: optionalString(formData, "clientOrgId"),
      territoryArea: optionalString(formData, "territoryArea"),
      clientCategoryPotential: optionalString(formData, "clientCategoryPotential"),
      clientProfileBusiness: optionalString(formData, "clientProfileBusiness"),
      latitude: optionalDecimal(formData, "latitude"),
      longitude: optionalDecimal(formData, "longitude"),
      callDate: optionalDate(formData, "callDate") ?? new Date(),
      contactName: optionalString(formData, "contactName"),
      contactNo: optionalString(formData, "contactNo"),
      address: optionalString(formData, "address"),
      emailTo: optionalString(formData, "emailTo"),
      emailCc: optionalString(formData, "emailCc"),
      services: parseList(formData, "services"),
      planType: optionalString(formData, "planType"),
      status: optionalString(formData, "status") ?? "Active",
      grade: optionalString(formData, "grade"),
      followup: formData.get("followup") === "on" || formData.get("followup") === "true",
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesCallSheet",
    entityId: created.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/call-sheet");
  return { ok: true };
}

export async function updateCallSheet(id: string, formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("edit");
  if (!check.ok) return check;
  const { session } = check;

  const salesPersonId = requiredString(formData, "salesPersonId");
  const activity = requiredString(formData, "activity");
  const salesPersonRemarks = requiredString(formData, "salesPersonRemarks");
  if (!salesPersonId) return { ok: false, error: "Sales Person is required." };
  if (!activity) return { ok: false, error: "Activity is required." };
  if (!salesPersonRemarks) return { ok: false, error: "Sales Person Remarks is required." };

  await prisma.salesCallSheet.update({
    where: { id },
    data: {
      salesPersonId,
      activity,
      salesPersonRemarks,
      clientOrgId: optionalString(formData, "clientOrgId"),
      territoryArea: optionalString(formData, "territoryArea"),
      clientCategoryPotential: optionalString(formData, "clientCategoryPotential"),
      clientProfileBusiness: optionalString(formData, "clientProfileBusiness"),
      latitude: optionalDecimal(formData, "latitude"),
      longitude: optionalDecimal(formData, "longitude"),
      callDate: optionalDate(formData, "callDate") ?? new Date(),
      contactName: optionalString(formData, "contactName"),
      contactNo: optionalString(formData, "contactNo"),
      address: optionalString(formData, "address"),
      emailTo: optionalString(formData, "emailTo"),
      emailCc: optionalString(formData, "emailCc"),
      services: parseList(formData, "services"),
      planType: optionalString(formData, "planType"),
      status: optionalString(formData, "status") ?? "Active",
      grade: optionalString(formData, "grade"),
      followup: formData.get("followup") === "on" || formData.get("followup") === "true",
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesCallSheet",
    entityId: id,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/call-sheet");
  return { ok: true };
}

export async function deleteCallSheet(id: string): Promise<MutateResult> {
  const check = await checkPermission("delete");
  if (!check.ok) return check;
  const { session } = check;

  await prisma.salesCallSheet.delete({ where: { id } });
  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesCallSheet",
    entityId: id,
    action: "DELETE",
    changedById: session.userId,
  });
  revalidatePath("/sales/call-sheet");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Sales Lead (04 "Create forms" > Sales Lead Details)
// ---------------------------------------------------------------------------

// Confirmed two-list picker values (04, Lead > Services).
const LEAD_SERVICE_OPTIONS = [
  "AIR EXPORT",
  "AIR IMPORT",
  "LCL EXPORT",
  "LCL IMPORT",
  "SEA EXPORT FULL CONTAINER LOAD",
  "SEA IMPORT FULL CONTAINER LOAD",
  "TRANSPORTATION",
];

export async function createLead(formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("create");
  if (!check.ok) return check;
  const { session } = check;

  const clientName = requiredString(formData, "clientName");
  const emailTo = requiredString(formData, "emailTo");
  const salespersonEmail = requiredString(formData, "salespersonEmail");
  const services = parseList(formData, "services");
  const followupDate = optionalDate(formData, "followupDate");
  if (!clientName) return { ok: false, error: "Client is required." };
  if (!emailTo) return { ok: false, error: "Email To is required." };
  if (!salespersonEmail) return { ok: false, error: "Salesperson Email ID is required." };
  if (services.length === 0) return { ok: false, error: "Services is required." };
  const invalidService = services.find((s) => !LEAD_SERVICE_OPTIONS.includes(s.toUpperCase()));
  if (invalidService) return { ok: false, error: `"${invalidService}" is not a valid service.` };
  if (!followupDate) return { ok: false, error: "Followup Date is required." };

  const created = await prisma.salesLead.create({
    data: {
      companyId: session.companyId,
      createdById: session.userId,
      clientName,
      emailTo,
      salespersonEmail,
      address: optionalString(formData, "address"),
      emailCc: optionalString(formData, "emailCc"),
      website: optionalString(formData, "website"),
      contactNo: optionalString(formData, "contactNo"),
      status: optionalString(formData, "status") ?? "Enquiry",
      followupDate,
      remarks: optionalString(formData, "remarks"),
      services: services.map((s) => s.toUpperCase()),
      countryId: optionalString(formData, "countryId"),
      contactPersonName: optionalString(formData, "contactPersonName"),
      action: optionalString(formData, "action"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesLead",
    entityId: created.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/lead");
  return { ok: true };
}

export async function updateLead(id: string, formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("edit");
  if (!check.ok) return check;
  const { session } = check;

  const clientName = requiredString(formData, "clientName");
  const emailTo = requiredString(formData, "emailTo");
  const salespersonEmail = requiredString(formData, "salespersonEmail");
  const services = parseList(formData, "services");
  const followupDate = optionalDate(formData, "followupDate");
  if (!clientName) return { ok: false, error: "Client is required." };
  if (!emailTo) return { ok: false, error: "Email To is required." };
  if (!salespersonEmail) return { ok: false, error: "Salesperson Email ID is required." };
  if (services.length === 0) return { ok: false, error: "Services is required." };
  const invalidService = services.find((s) => !LEAD_SERVICE_OPTIONS.includes(s.toUpperCase()));
  if (invalidService) return { ok: false, error: `"${invalidService}" is not a valid service.` };
  if (!followupDate) return { ok: false, error: "Followup Date is required." };

  await prisma.salesLead.update({
    where: { id },
    data: {
      clientName,
      emailTo,
      salespersonEmail,
      address: optionalString(formData, "address"),
      emailCc: optionalString(formData, "emailCc"),
      website: optionalString(formData, "website"),
      contactNo: optionalString(formData, "contactNo"),
      status: optionalString(formData, "status") ?? "Enquiry",
      followupDate,
      remarks: optionalString(formData, "remarks"),
      services: services.map((s) => s.toUpperCase()),
      countryId: optionalString(formData, "countryId"),
      contactPersonName: optionalString(formData, "contactPersonName"),
      action: optionalString(formData, "action"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesLead",
    entityId: id,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/lead");
  return { ok: true };
}

export async function deleteLead(id: string): Promise<MutateResult> {
  const check = await checkPermission("delete");
  if (!check.ok) return check;
  const { session } = check;

  await prisma.salesLead.delete({ where: { id } });
  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesLead",
    entityId: id,
    action: "DELETE",
    changedById: session.userId,
  });
  revalidatePath("/sales/lead");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Rate Charges / Tariff Sheet (04 "Create forms" > Rate Charges)
// ---------------------------------------------------------------------------

export async function createRateCharge(formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("create");
  if (!check.ok) return check;
  const { session } = check;

  const saleCost = requiredString(formData, "saleCost");
  const ownerOrgId = requiredString(formData, "ownerOrgId");
  const clientOrgId = requiredString(formData, "clientOrgId");
  const carrierOrgId = requiredString(formData, "carrierOrgId");
  const tariffMode = requiredString(formData, "tariffMode");
  const ofdType = requiredString(formData, "ofdType");
  const chargeDescriptionId = requiredString(formData, "chargeDescriptionId");
  const destination = requiredString(formData, "destination");
  const currencyId = requiredString(formData, "currencyId");
  const prepaidCollect = requiredString(formData, "prepaidCollect");
  if (!saleCost) return { ok: false, error: "Sale / Cost is required." };
  if (!ownerOrgId) return { ok: false, error: "Owner is required." };
  if (!clientOrgId) return { ok: false, error: "Client is required." };
  if (!carrierOrgId) return { ok: false, error: "Carrier is required." };
  if (!tariffMode) return { ok: false, error: "Tariff Mode is required." };
  if (!ofdType) return { ok: false, error: "OFD Type is required." };
  if (!chargeDescriptionId) return { ok: false, error: "Charge Description is required." };
  if (!destination) return { ok: false, error: "Destination is required." };
  if (!currencyId) return { ok: false, error: "Currency is required." };
  if (!prepaidCollect) return { ok: false, error: "Prepaid / Collect is required." };

  const created = await prisma.rateCharge.create({
    data: {
      companyId: session.companyId,
      createdById: session.userId,
      rateType: optionalString(formData, "rateType") ?? "General",
      saleCost,
      ownerOrgId,
      clientOrgId,
      carrierOrgId,
      tariffMode,
      ofdType,
      chargeDescriptionId,
      rate: optionalString(formData, "rate") ?? "ALL",
      origin: optionalString(formData, "origin"),
      destination,
      routingPort: optionalString(formData, "routingPort"),
      transhipmentPort: optionalString(formData, "transhipmentPort"),
      currencyId,
      prepaidCollect,
      currencyRate: optionalDecimal(formData, "currencyRate"),
      quantity: optionalDecimal(formData, "quantity"),
      quantityAmount: optionalDecimal(formData, "quantityAmount"),
      currencyAmount: optionalDecimal(formData, "currencyAmount"),
      localAmount: optionalDecimal(formData, "localAmount"),
      drCr: optionalString(formData, "drCr") ?? "Cr",
      minimum: optionalDecimal(formData, "minimum"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "RateCharge",
    entityId: created.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/rate-charges");
  return { ok: true };
}

export async function updateRateCharge(id: string, formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("edit");
  if (!check.ok) return check;
  const { session } = check;

  const saleCost = requiredString(formData, "saleCost");
  const ownerOrgId = requiredString(formData, "ownerOrgId");
  const clientOrgId = requiredString(formData, "clientOrgId");
  const carrierOrgId = requiredString(formData, "carrierOrgId");
  const tariffMode = requiredString(formData, "tariffMode");
  const ofdType = requiredString(formData, "ofdType");
  const chargeDescriptionId = requiredString(formData, "chargeDescriptionId");
  const destination = requiredString(formData, "destination");
  const currencyId = requiredString(formData, "currencyId");
  const prepaidCollect = requiredString(formData, "prepaidCollect");
  if (!saleCost) return { ok: false, error: "Sale / Cost is required." };
  if (!ownerOrgId) return { ok: false, error: "Owner is required." };
  if (!clientOrgId) return { ok: false, error: "Client is required." };
  if (!carrierOrgId) return { ok: false, error: "Carrier is required." };
  if (!tariffMode) return { ok: false, error: "Tariff Mode is required." };
  if (!ofdType) return { ok: false, error: "OFD Type is required." };
  if (!chargeDescriptionId) return { ok: false, error: "Charge Description is required." };
  if (!destination) return { ok: false, error: "Destination is required." };
  if (!currencyId) return { ok: false, error: "Currency is required." };
  if (!prepaidCollect) return { ok: false, error: "Prepaid / Collect is required." };

  await prisma.rateCharge.update({
    where: { id },
    data: {
      rateType: optionalString(formData, "rateType") ?? "General",
      saleCost,
      ownerOrgId,
      clientOrgId,
      carrierOrgId,
      tariffMode,
      ofdType,
      chargeDescriptionId,
      rate: optionalString(formData, "rate") ?? "ALL",
      origin: optionalString(formData, "origin"),
      destination,
      routingPort: optionalString(formData, "routingPort"),
      transhipmentPort: optionalString(formData, "transhipmentPort"),
      currencyId,
      prepaidCollect,
      currencyRate: optionalDecimal(formData, "currencyRate"),
      quantity: optionalDecimal(formData, "quantity"),
      quantityAmount: optionalDecimal(formData, "quantityAmount"),
      currencyAmount: optionalDecimal(formData, "currencyAmount"),
      localAmount: optionalDecimal(formData, "localAmount"),
      drCr: optionalString(formData, "drCr") ?? "Cr",
      minimum: optionalDecimal(formData, "minimum"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "RateCharge",
    entityId: id,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/rate-charges");
  return { ok: true };
}

export async function deleteRateCharge(id: string): Promise<MutateResult> {
  const check = await checkPermission("delete");
  if (!check.ok) return check;
  const { session } = check;

  await prisma.rateCharge.delete({ where: { id } });
  await recordAudit({
    companyId: session.companyId,
    entityType: "RateCharge",
    entityId: id,
    action: "DELETE",
    changedById: session.userId,
  });
  revalidatePath("/sales/rate-charges");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Sales Budget (04 "Create forms" > Sales Budget)
// ---------------------------------------------------------------------------

export async function createSalesBudget(formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("create");
  if (!check.ok) return check;
  const { session } = check;

  const salesmanId = requiredString(formData, "salesmanId");
  const date = optionalDate(formData, "date");
  const frequency = requiredString(formData, "frequency");
  if (!salesmanId) return { ok: false, error: "Salesman is required." };
  if (!date) return { ok: false, error: "Date is required." };
  if (!frequency) return { ok: false, error: "Frequency is required." };

  const created = await prisma.salesBudget.create({
    data: {
      companyId: session.companyId,
      createdById: session.userId,
      salesmanId,
      date,
      frequency,
      department: optionalString(formData, "department") as Department | null,
      regionId: optionalString(formData, "regionId"),
      porId: optionalString(formData, "porId"),
      pofId: optionalString(formData, "pofId"),
      carrierOrgId: optionalString(formData, "carrierOrgId"),
      clientOrgId: optionalString(formData, "clientOrgId"),
      noOfShipment: optionalInt(formData, "noOfShipment"),
      noOf20: optionalInt(formData, "noOf20"),
      noOf40: optionalInt(formData, "noOf40"),
      noOfTeu: optionalInt(formData, "noOfTeu"),
      volume: optionalDecimal(formData, "volume"),
      weight: optionalDecimal(formData, "weight"),
      saleLocalAmount: optionalDecimal(formData, "saleLocalAmount"),
      costLocalAmount: optionalDecimal(formData, "costLocalAmount"),
      gpLocalAmount: optionalDecimal(formData, "gpLocalAmount"),
      saleUsdAmount: optionalDecimal(formData, "saleUsdAmount"),
      costUsdAmount: optionalDecimal(formData, "costUsdAmount"),
      gpUsdAmount: optionalDecimal(formData, "gpUsdAmount"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesBudget",
    entityId: created.id,
    action: "CREATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/sales-budget");
  return { ok: true };
}

export async function updateSalesBudget(id: string, formData: FormData): Promise<MutateResult> {
  const check = await checkPermission("edit");
  if (!check.ok) return check;
  const { session } = check;

  const salesmanId = requiredString(formData, "salesmanId");
  const date = optionalDate(formData, "date");
  const frequency = requiredString(formData, "frequency");
  if (!salesmanId) return { ok: false, error: "Salesman is required." };
  if (!date) return { ok: false, error: "Date is required." };
  if (!frequency) return { ok: false, error: "Frequency is required." };

  await prisma.salesBudget.update({
    where: { id },
    data: {
      salesmanId,
      date,
      frequency,
      department: optionalString(formData, "department") as Department | null,
      regionId: optionalString(formData, "regionId"),
      porId: optionalString(formData, "porId"),
      pofId: optionalString(formData, "pofId"),
      carrierOrgId: optionalString(formData, "carrierOrgId"),
      clientOrgId: optionalString(formData, "clientOrgId"),
      noOfShipment: optionalInt(formData, "noOfShipment"),
      noOf20: optionalInt(formData, "noOf20"),
      noOf40: optionalInt(formData, "noOf40"),
      noOfTeu: optionalInt(formData, "noOfTeu"),
      volume: optionalDecimal(formData, "volume"),
      weight: optionalDecimal(formData, "weight"),
      saleLocalAmount: optionalDecimal(formData, "saleLocalAmount"),
      costLocalAmount: optionalDecimal(formData, "costLocalAmount"),
      gpLocalAmount: optionalDecimal(formData, "gpLocalAmount"),
      saleUsdAmount: optionalDecimal(formData, "saleUsdAmount"),
      costUsdAmount: optionalDecimal(formData, "costUsdAmount"),
      gpUsdAmount: optionalDecimal(formData, "gpUsdAmount"),
      remarks: optionalString(formData, "remarks"),
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesBudget",
    entityId: id,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath("/sales/sales-budget");
  return { ok: true };
}

export async function deleteSalesBudget(id: string): Promise<MutateResult> {
  const check = await checkPermission("delete");
  if (!check.ok) return check;
  const { session } = check;

  await prisma.salesBudget.delete({ where: { id } });
  await recordAudit({
    companyId: session.companyId,
    entityType: "SalesBudget",
    entityId: id,
    action: "DELETE",
    changedById: session.userId,
  });
  revalidatePath("/sales/sales-budget");
  return { ok: true };
}
