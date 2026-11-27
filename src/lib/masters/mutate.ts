import { Prisma } from "@/generated/prisma/client";
import { recordAudit } from "@/lib/audit";
import { getMasterDef } from "@/lib/masters/registry";
import type { FieldDef } from "@/lib/masters/registry";
import type { SessionContext } from "@/lib/auth";
import { requirePermission, PermissionDeniedError } from "@/lib/permissions";

function coerceValue(field: FieldDef, raw: FormDataEntryValue | null) {
  if (field.type === "checkbox") return raw === "on" || raw === "true";
  const str = typeof raw === "string" ? raw.trim() : "";
  if (str === "") return field.required ? undefined : null;
  switch (field.type) {
    case "number":
      return Number(str);
    case "decimal":
      return new Prisma.Decimal(str);
    case "date":
      return new Date(str);
    default:
      return str;
  }
}

export type MutateResult = { ok: true } | { ok: false; error: string };

export async function upsertMasterRecord(
  key: string,
  session: SessionContext,
  id: string | null,
  formData: FormData
): Promise<MutateResult> {
  const def = getMasterDef(key);
  if (!def) return { ok: false, error: "Unknown master." };

  try {
    requirePermission(session, def.moduleCode ?? "MASTERS", id ? "edit" : "create");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { ok: false, error: err.message };
    throw err;
  }

  const companyId = session.companyId;
  const userId = session.userId;

  const fields = await def.buildFields(def.companyScoped ? companyId : null);
  const data: Record<string, unknown> = {};

  for (const field of fields) {
    const value = coerceValue(field, formData.get(field.name));
    if (value === undefined) {
      return { ok: false, error: `${field.label} is required.` };
    }
    data[field.name] = value;
  }

  if (def.companyScoped) {
    data.companyId = companyId;
  }

  const delegate = def.delegate as unknown as {
    create: (args: { data: Record<string, unknown> }) => Promise<{ id: string }>;
    update: (args: { where: { id: string }; data: Record<string, unknown> }) => Promise<{ id: string }>;
  };

  try {
    if (id) {
      const updated = await delegate.update({ where: { id }, data });
      await recordAudit({
        companyId,
        entityType: def.label,
        entityId: updated.id,
        action: "UPDATE",
        changedById: userId,
        diff: data,
      });
    } else {
      const created = await delegate.create({ data });
      await recordAudit({
        companyId,
        entityType: def.label,
        entityId: created.id,
        action: "CREATE",
        changedById: userId,
        diff: data,
      });
    }
    return { ok: true };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "A record with these values already exists." };
    }
    return { ok: false, error: "Could not save this record." };
  }
}

export async function deleteMasterRecord(
  key: string,
  session: SessionContext,
  id: string
): Promise<MutateResult> {
  const def = getMasterDef(key);
  if (!def) return { ok: false, error: "Unknown master." };

  try {
    requirePermission(session, def.moduleCode ?? "MASTERS", "delete");
  } catch (err) {
    if (err instanceof PermissionDeniedError) return { ok: false, error: err.message };
    throw err;
  }

  const companyId = session.companyId;
  const userId = session.userId;

  const delegate = def.delegate as unknown as {
    delete: (args: { where: { id: string } }) => Promise<{ id: string }>;
  };

  try {
    await delegate.delete({ where: { id } });
    await recordAudit({
      companyId,
      entityType: def.label,
      entityId: id,
      action: "DELETE",
      changedById: userId,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "This record is referenced elsewhere and cannot be deleted." };
  }
}
