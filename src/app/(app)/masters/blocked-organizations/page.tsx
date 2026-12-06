import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableColumn, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function BlockedOrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) notFound();

  const sp = await searchParams;
  const primaryType = param(sp, "primaryType");

  const where: Prisma.OrganizationWhereInput = {
    companyId: session.companyId,
    status: "BLOCK",
    ...(primaryType ? { primaryType: { contains: primaryType, mode: "insensitive" } } : {}),
  };

  const orgs = await prisma.organization.findMany({
    where,
    orderBy: { name: "asc" },
  });

  const fields: FilterFieldDef[] = [{ type: "text", name: "primaryType", label: "Type" }];

  const canEdit = hasPermission(session, "MASTERS", "edit");

  async function unblockAction(id: string) {
    "use server";
    const s = await getSession();
    if (!s) throw new Error("UNAUTHENTICATED");
    requirePermission(s, "MASTERS", "edit");

    const org = await prisma.organization.update({ where: { id }, data: { status: "ACTIVE" } });
    await recordAudit({
      companyId: s.companyId,
      entityType: "Organization",
      entityId: org.id,
      action: "STATUS_CHANGE",
      changedById: s.userId,
      diff: { status: "ACTIVE" },
      remarks: "Unblocked from Blocked Organization List",
    });
    revalidatePath("/masters/blocked-organizations");
  }

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Blocked Organization List</h1>
      <p className="mb-4 text-sm text-text-dim">View, manage, and delete blocked organizations as needed.</p>

      <FilterPanel showDateRange={false} fields={fields} values={{ primaryType }} />

      <SearchableTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "type", label: "Type" },
          ...(canEdit ? [{ key: "action", label: "Action" } satisfies SearchableColumn] : []),
        ]}
        rows={orgs.map((org): SearchableRow => ({
          key: org.id,
          search: [org.code, org.name, org.primaryType].filter(Boolean).join(" "),
          cells: {
            code: org.code,
            name: org.name,
            type: <span className="text-text-dim">{org.primaryType ?? "—"}</span>,
            ...(canEdit
              ? {
                  action: (
                    <form action={unblockAction.bind(null, org.id)}>
                      <button type="submit" className="text-accent hover:underline">
                        Unblock
                      </button>
                    </form>
                  ),
                }
              : {}),
          },
        }))}
        emptyMessage="No blocked organizations."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
