import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function OrganizationsListPage() {
  const session = await getSession();
  if (!session) return null;

  const organizations = await prisma.organization.findMany({
    where: { companyId: session.companyId },
    include: { categories: true },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Organizations</h1>
        <Link
          href="/masters/organizations/new"
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
        >
          Create
        </Link>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Categories</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {organizations.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-text-faint">
                  No organizations yet.
                </td>
              </tr>
            )}
            {organizations.map((org) => (
              <tr key={org.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/masters/organizations/${org.id}`} className="text-accent hover:underline">
                    {org.code}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text">{org.name}</td>
                <td className="px-3 py-2 text-text-dim">
                  {org.categories.map((c) => c.category).join(", ") || "—"}
                </td>
                <td className="px-3 py-2 text-text-dim">{org.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
