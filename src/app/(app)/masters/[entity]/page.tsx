import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { getMasterDef } from "@/lib/masters/registry";
import { listMasterRows, listMasterRawRecords } from "@/lib/masters/data";
import { upsertMasterRecord, deleteMasterRecord } from "@/lib/masters/mutate";
import { MasterListClient } from "@/components/masters/MasterListClient";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { hasPermission } from "@/lib/permissions";
import type { Status } from "@/generated/prisma/client";

export default async function MasterEntityPage({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { entity } = await params;
  const def = getMasterDef(entity);
  if (!def) notFound();

  const session = await getSession();
  if (!session) notFound();

  const sp = await searchParams;
  const hasStatusColumn = def.columns.some((c) => c.key === "status");
  const status = hasStatusColumn ? param(sp, "status") : undefined;

  const [rows, fields, recordValues] = await Promise.all([
    listMasterRows(entity, session.companyId, status as Status | undefined),
    def.buildFields(def.companyScoped ? session.companyId : null),
    listMasterRawRecords(entity, session.companyId),
  ]);

  const filterFields: FilterFieldDef[] = hasStatusColumn
    ? [
        {
          type: "select",
          name: "status",
          label: "Status",
          options: [
            { value: "ACTIVE", label: "Active" },
            { value: "INVALID", label: "Invalid" },
            { value: "BLOCK", label: "Block" },
          ],
        },
      ]
    : [];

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
      filterPanel={
        hasStatusColumn ? <FilterPanel showDateRange={false} fields={filterFields} values={{ status }} /> : undefined
      }
    />
  );
}
