import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RoleForm } from "@/components/administrator/RoleForm";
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
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full max-w-xl text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Description</th>
              <th className="px-3 py-2 font-medium">Users</th>
            </tr>
          </thead>
          <tbody>
            {roles.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-text-faint">
                  No roles yet — users without a role have unrestricted access to their granted modules.
                </td>
              </tr>
            )}
            {roles.map((r) => (
              <tr key={r.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/administrator/roles/${r.id}`} className="text-accent hover:underline">
                    {r.name}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text-dim">{r.description ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{r._count.users}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
