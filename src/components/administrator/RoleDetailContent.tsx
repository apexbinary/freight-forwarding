import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { savePermissions } from "@/app/(app)/administrator/actions";

export async function RoleDetailContent({ id, showBackLink = true }: { id: string; showBackLink?: boolean }) {
  const session = await getSession();
  if (!session) notFound();

  const role = await prisma.role.findFirst({ where: { id, companyId: session.companyId } });
  if (!role) notFound();

  const [modules, permissions] = await Promise.all([
    prisma.module.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.rolePermission.findMany({ where: { roleId: id } }),
  ]);
  const permByModule = new Map(permissions.map((p) => [p.moduleId, p]));

  const boundSave = savePermissions.bind(null, role.id);

  return (
    <div>
      <DetailHeader
        title={role.name}
        subtitle={role.description ?? undefined}
        backHref="/administrator/roles"
        showBackLink={showBackLink}
      />

      <form action={boundSave}>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-1 text-text-dim">
              <tr>
                <th className="px-3 py-2 font-medium">Module</th>
                <th className="px-3 py-2 font-medium text-center">View</th>
                <th className="px-3 py-2 font-medium text-center">Create</th>
                <th className="px-3 py-2 font-medium text-center">Edit</th>
                <th className="px-3 py-2 font-medium text-center">Delete</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((m) => {
                const perm = permByModule.get(m.id);
                return (
                  <tr key={m.id} className="border-t border-border-soft text-text">
                    <td className="px-3 py-2">{m.name}</td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" name={`view_${m.id}`} defaultChecked={perm?.canView ?? true} className="h-4 w-4" />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" name={`create_${m.id}`} defaultChecked={perm?.canCreate ?? false} className="h-4 w-4" />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" name={`edit_${m.id}`} defaultChecked={perm?.canEdit ?? false} className="h-4 w-4" />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" name={`delete_${m.id}`} defaultChecked={perm?.canDelete ?? false} className="h-4 w-4" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button type="submit" className="mt-4 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Save Permissions
        </button>
      </form>
    </div>
  );
}
