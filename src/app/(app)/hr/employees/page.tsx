import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { getMasterDef } from "@/lib/masters/registry";
import { listMasterRows, listMasterRawRecords } from "@/lib/masters/data";
import { upsertMasterRecord, deleteMasterRecord } from "@/lib/masters/mutate";
import { MasterListClient } from "@/components/masters/MasterListClient";
import { hasPermission } from "@/lib/permissions";

const ENTITY = "employees";

export default async function EmployeesPage() {
  const def = getMasterDef(ENTITY);
  if (!def) notFound();

  const session = await getSession();
  if (!session) notFound();

  const [rows, fields, recordValues] = await Promise.all([
    listMasterRows(ENTITY, session.companyId),
    def.buildFields(def.companyScoped ? session.companyId : null),
    listMasterRawRecords(ENTITY, session.companyId),
  ]);

  async function createAction(formData: FormData) {
    "use server";
    const s = await getSession();
    if (!s) throw new Error("UNAUTHENTICATED");
    const result = await upsertMasterRecord(ENTITY, s, null, formData);
    if (result.ok) revalidatePath("/hr/employees");
    return result;
  }

  async function updateAction(id: string, formData: FormData) {
    "use server";
    const s = await getSession();
    if (!s) throw new Error("UNAUTHENTICATED");
    const result = await upsertMasterRecord(ENTITY, s, id, formData);
    if (result.ok) revalidatePath("/hr/employees");
    return result;
  }

  async function deleteAction(id: string) {
    "use server";
    const s = await getSession();
    if (!s) throw new Error("UNAUTHENTICATED");
    const result = await deleteMasterRecord(ENTITY, s, id);
    if (result.ok) revalidatePath("/hr/employees");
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
      canCreate={hasPermission(session, "HR", "create")}
      canEdit={hasPermission(session, "HR", "edit")}
      canDelete={hasPermission(session, "HR", "delete")}
    />
  );
}
