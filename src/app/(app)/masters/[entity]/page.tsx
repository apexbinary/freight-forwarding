import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { getMasterDef } from "@/lib/masters/registry";
import { listMasterRows, listMasterRawRecords } from "@/lib/masters/data";
import { upsertMasterRecord, deleteMasterRecord } from "@/lib/masters/mutate";
import { MasterListClient } from "@/components/masters/MasterListClient";
import { hasPermission } from "@/lib/permissions";

export default async function MasterEntityPage({
  params,
}: {
  params: Promise<{ entity: string }>;
}) {
  const { entity } = await params;
  const def = getMasterDef(entity);
  if (!def) notFound();

  const session = await getSession();
  if (!session) notFound();

  const [rows, fields, recordValues] = await Promise.all([
    listMasterRows(entity, session.companyId),
    def.buildFields(def.companyScoped ? session.companyId : null),
    listMasterRawRecords(entity, session.companyId),
  ]);

  async function createAction(formData: FormData) {
    "use server";
    const s = await getSession();
    if (!s) throw new Error("UNAUTHENTICATED");
    const result = await upsertMasterRecord(entity, s, null, formData);
    if (result.ok) revalidatePath(`/masters/${entity}`);
    return result;
  }

  async function updateAction(id: string, formData: FormData) {
    "use server";
    const s = await getSession();
    if (!s) throw new Error("UNAUTHENTICATED");
    const result = await upsertMasterRecord(entity, s, id, formData);
    if (result.ok) revalidatePath(`/masters/${entity}`);
    return result;
  }

  async function deleteAction(id: string) {
    "use server";
    const s = await getSession();
    if (!s) throw new Error("UNAUTHENTICATED");
    const result = await deleteMasterRecord(entity, s, id);
    if (result.ok) revalidatePath(`/masters/${entity}`);
    return result;
  }

  return (
    <MasterListClient
      label={def.label}
      pluralLabel={def.pluralLabel}
      columns={def.columns}
      rows={rows}
      fields={fields}
      recordValues={recordValues}
      createAction={createAction}
      updateAction={updateAction}
      deleteAction={deleteAction}
      canCreate={hasPermission(session, def.moduleCode ?? "MASTERS", "create")}
      canEdit={hasPermission(session, def.moduleCode ?? "MASTERS", "edit")}
      canDelete={hasPermission(session, def.moduleCode ?? "MASTERS", "delete")}
    />
  );
}
