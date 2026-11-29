import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { requirePermission, hasPermission } from "@/lib/permissions";

export default async function BlockedOrganizationsPage() {
  const session = await getSession();
  if (!session) notFound();

  const orgs = await prisma.organization.findMany({
    where: { companyId: session.companyId, status: "BLOCK" },
    orderBy: { name: "asc" },
  });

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

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Type</th>
              {canEdit && <th className="px-3 py-2 font-medium">Action</th>}
            </tr>
          </thead>
          <tbody>
            {orgs.length === 0 && (
              <tr>
                <td colSpan={canEdit ? 4 : 3} className="px-3 py-6 text-center text-text-faint">
                  No blocked organizations.
                </td>
              </tr>
            )}
            {orgs.map((org) => (
              <tr key={org.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">{org.code}</td>
                <td className="px-3 py-2 text-text">{org.name}</td>
                <td className="px-3 py-2 text-text-dim">{org.primaryType ?? "—"}</td>
                {canEdit && (
                  <td className="px-3 py-2">
                    <form action={unblockAction.bind(null, org.id)}>
                      <button type="submit" className="text-accent hover:underline">
                        Unblock
                      </button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
