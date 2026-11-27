"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";

export async function createRole(_prev: { error?: string } | undefined, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  try {
    requirePermission(session, "ADMINISTRATOR", "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { error: err.message };
    throw err;
  }

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };

  try {
    const role = await prisma.role.create({
      data: {
        companyId: session.companyId,
        name,
        description: String(formData.get("description") ?? "") || null,
      },
    });

    await recordAudit({
      companyId: session.companyId,
      entityType: "Role",
      entityId: role.id,
      action: "CREATE",
      changedById: session.userId,
    });

    revalidatePath("/administrator/roles");
    return { ok: true as const, roleId: role.id };
  } catch {
    return { error: "A role with this name already exists." };
  }
}

export async function savePermissions(roleId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "ADMINISTRATOR", "edit");

  const modules = await prisma.module.findMany();

  await prisma.$transaction(
    modules.map((m) =>
      prisma.rolePermission.upsert({
        where: { roleId_moduleId: { roleId, moduleId: m.id } },
        update: {
          canView: formData.get(`view_${m.id}`) === "on",
          canCreate: formData.get(`create_${m.id}`) === "on",
          canEdit: formData.get(`edit_${m.id}`) === "on",
          canDelete: formData.get(`delete_${m.id}`) === "on",
        },
        create: {
          roleId,
          moduleId: m.id,
          canView: formData.get(`view_${m.id}`) === "on",
          canCreate: formData.get(`create_${m.id}`) === "on",
          canEdit: formData.get(`edit_${m.id}`) === "on",
          canDelete: formData.get(`delete_${m.id}`) === "on",
        },
      })
    )
  );

  await recordAudit({
    companyId: session.companyId,
    entityType: "Role",
    entityId: roleId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: "Updated permissions",
  });

  revalidatePath(`/administrator/roles/${roleId}`);
}

export async function assignUserRole(userId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  requirePermission(session, "ADMINISTRATOR", "edit");

  const roleId = String(formData.get("roleId") ?? "") || null;

  await prisma.user.update({
    where: { id: userId, companyId: session.companyId },
    data: { roleId },
  });

  await recordAudit({
    companyId: session.companyId,
    entityType: "User",
    entityId: userId,
    action: "UPDATE",
    changedById: session.userId,
    remarks: roleId ? `Role assigned: ${roleId}` : "Role cleared (unrestricted)",
  });

  revalidatePath("/administrator/users");
}
