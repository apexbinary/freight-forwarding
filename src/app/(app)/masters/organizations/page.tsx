import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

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

      <SearchableTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "categories", label: "Categories" },
          { key: "status", label: "Status" },
        ]}
        rows={organizations.map((org): SearchableRow => {
          const categories = org.categories.map((c) => c.category).join(", ") || "—";
          return {
            key: org.id,
            search: [org.code, org.name, categories, org.status].filter(Boolean).join(" "),
            cells: {
              code: (
                <Link href={`/masters/organizations/${org.id}`} className="text-accent hover:underline">
                  {org.code}
                </Link>
              ),
              name: org.name,
              categories: <span className="text-text-dim">{categories}</span>,
              status: <span className="text-text-dim">{org.status}</span>,
            },
          };
        })}
        emptyMessage="No organizations yet."
        searchPlaceholder="Search by code, name, category, status…"
      />
    </div>
  );
}
