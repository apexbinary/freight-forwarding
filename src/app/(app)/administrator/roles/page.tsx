import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RoleForm } from "@/components/administrator/RoleForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { createRole } from "../actions";

export default async function RolesListPage() {
  const session = await getSession();
  if (!session) return null;

  const roles = await prisma.role.findMany({
    where: { companyId: session.companyId },
    include: { _count: { select: { users: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Roles & Permissions</h1>
      <RoleForm action={createRole} />
      <SearchableTable
        columns={[
          { key: "name", label: "Name" },
          { key: "description", label: "Description" },
          { key: "users", label: "Users" },
        ]}
        rows={roles.map((r): SearchableRow => ({
          key: r.id,
          search: [r.name, r.description].filter(Boolean).join(" "),
          cells: {
            name: (
              <Link href={`/administrator/roles/${r.id}`} className="text-accent hover:underline">
                {r.name}
              </Link>
            ),
            description: <span className="text-text-dim">{r.description ?? "—"}</span>,
            users: <span className="text-text-dim">{r._count.users}</span>,
          },
        }))}
        emptyMessage="No roles yet — users without a role have unrestricted access to their granted modules."
        searchPlaceholder="Search by role name, description…"
      />
    </div>
  );
}
