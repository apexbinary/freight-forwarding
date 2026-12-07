"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";
import { ORG_CATEGORIES } from "@/lib/masters/orgCategories";

function optionalString(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : v;
}

function optionalDate(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v === "" ? null : new Date(v);
}

function organizationExtraFields(formData: FormData) {
  return {
    branchId: optionalString(formData, "branchId"),
    organizationGroupId: optionalString(formData, "organizationGroupId"),
    portId: optionalString(formData, "portId"),
    logoUrl: optionalString(formData, "logoUrl"),
    vendorCode: optionalString(formData, "vendorCode"),
    nameLocal: optionalString(formData, "nameLocal"),
    airlineNumber: optionalString(formData, "airlineNumber"),
    trackingLink: optionalString(formData, "trackingLink"),
    blacklistedDate: optionalDate(formData, "blacklistedDate"),
    blacklistedReason: optionalString(formData, "blacklistedReason"),
    isSpecialZone: formData.get("isSpecialZone") === "on",
    isTaxExempted: formData.get("isTaxExempted") === "on",
    taxRecipientType: optionalString(formData, "taxRecipientType"),
    taxpayerType: optionalString(formData, "taxpayerType"),
    isKycRequired: formData.get("isKycRequired") === "on",
    kycCompletedDate: optionalDate(formData, "kycCompletedDate"),
    kycValidUpto: optionalDate(formData, "kycValidUpto"),
    remarks: optionalString(formData, "remarks"),
  };
}

export async function createOrganization(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "MASTERS", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  if (!code || !name) return { error: "Code and Name are required." };

  const categories = ORG_CATEGORIES.filter((c) => formData.get(`category_${c}`) === "on");

  try {
    const org = await prisma.organization.create({
      data: {
        companyId: session.companyId,
        code,
        name,
        primaryType: String(formData.get("primaryType") ?? "") || null,
        website: String(formData.get("website") ?? "") || null,
        phone: String(formData.get("phone") ?? "") || null,
        email: String(formData.get("email") ?? "") || null,
        gstin: String(formData.get("gstin") ?? "") || null,
        ...organizationExtraFields(formData),
        categories: { create: categories.map((category) => ({ category })) },
      },
    });

    await recordAudit({
      companyId: session.companyId,
      entityType: "Organization",
      entityId: org.id,
      action: "CREATE",
      changedById: session.userId,
    });

    revalidatePath("/masters/organizations");
    redirect(`/masters/organizations/${org.id}`);
  } catch {
    return { error: "Could not create organization. Code may already be in use." };
  }
}

export async function updateOrganization(id: string, _prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "MASTERS", "edit");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };

  const categories = ORG_CATEGORIES.filter((c) => formData.get(`category_${c}`) === "on");

  await prisma.organization.update({
    where: { id },
    data: {
      name,
      primaryType: String(formData.get("primaryType") ?? "") || null,
      website: String(formData.get("website") ?? "") || null,
      phone: String(formData.get("phone") ?? "") || null,
      email: String(formData.get("email") ?? "") || null,
      gstin: String(formData.get("gstin") ?? "") || null,
      status: (String(formData.get("status") ?? "ACTIVE") as "ACTIVE" | "INVALID" | "BLOCK"),
      ...organizationExtraFields(formData),
      categories: {
        deleteMany: {},
        create: categories.map((category) => ({ category })),
      },
    },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Organization",
    entityId: id,
    action: "UPDATE",
    changedById: session.userId,
  });

  revalidatePath(`/masters/organizations/${id}`);
  redirect(`/masters/organizations/${id}`);
}

export async function addOrganizationContact(organizationId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  await prisma.organizationContact.create({
    data: {
      organizationId,
      name,
      designation: String(formData.get("designation") ?? "") || null,
      phone: String(formData.get("phone") ?? "") || null,
      mobile: String(formData.get("mobile") ?? "") || null,
      email: String(formData.get("email") ?? "") || null,
    },
  });

  revalidatePath(`/masters/organizations/${organizationId}`);
}

export async function addOrganizationAddress(organizationId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  await prisma.organizationAddress.create({
    data: {
      organizationId,
      type: String(formData.get("type") ?? "PRIMARY"),
      line1: String(formData.get("line1") ?? "") || null,
      line2: String(formData.get("line2") ?? "") || null,
      stateCode: String(formData.get("stateCode") ?? "") || null,
      pinCode: String(formData.get("pinCode") ?? "") || null,
      gstin: String(formData.get("gstin") ?? "") || null,
    },
  });

  revalidatePath(`/masters/organizations/${organizationId}`);
}

export async function addOrganizationAccount(organizationId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const currencyId = String(formData.get("currencyId") ?? "");
  if (!currencyId) return;

  await prisma.organizationAccount.create({
    data: {
      organizationId,
      branchId: session.branchId,
      currencyId,
      coaCode: String(formData.get("coaCode") ?? "") || null,
    },
  });

  revalidatePath(`/masters/organizations/${organizationId}`);
}
