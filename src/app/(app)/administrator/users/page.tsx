import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AssignRoleSelect } from "@/components/administrator/AssignRoleSelect";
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
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Username</th>
              <th className="px-3 py-2 font-medium">Display Name</th>
              <th className="px-3 py-2 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">{u.username}</td>
                <td className="px-3 py-2 text-text-dim">{u.displayName}</td>
                <td className="px-3 py-2">
                  <AssignRoleSelect
                    action={assignUserRole.bind(null, u.id)}
                    currentRoleId={u.roleId}
                    roles={roles.map((r) => ({ value: r.id, label: r.name }))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
