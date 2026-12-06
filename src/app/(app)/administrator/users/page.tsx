import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AssignRoleSelect } from "@/components/administrator/AssignRoleSelect";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { assignUserRole } from "../actions";

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session) return null;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      where: { companyId: session.companyId },
      include: { role: true },
      orderBy: { username: "asc" },
    }),
    prisma.role.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Users</h1>
      <p className="mb-4 text-sm text-text-dim">
        &ldquo;Unrestricted&rdquo; means full access to every module the user is already granted — the same as before roles existed.
      </p>
      <SearchableTable
        columns={[
          { key: "username", label: "Username" },
          { key: "displayName", label: "Display Name" },
          { key: "role", label: "Role" },
        ]}
        rows={users.map((u): SearchableRow => ({
          key: u.id,
          search: [u.username, u.displayName, u.role?.name].filter(Boolean).join(" "),
          cells: {
            username: u.username,
            displayName: <span className="text-text-dim">{u.displayName}</span>,
            role: (
              <AssignRoleSelect
                action={assignUserRole.bind(null, u.id)}
                currentRoleId={u.roleId}
                roles={roles.map((r) => ({ value: r.id, label: r.name }))}
              />
            ),
          },
        }))}
        emptyMessage="No users yet."
        searchPlaceholder="Search by username, display name, role…"
      />
    </div>
  );
}
