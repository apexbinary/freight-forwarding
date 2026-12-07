import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { OrgCategory, Prisma, Status } from "@/generated/prisma/client";
import { ORG_CATEGORIES } from "@/lib/masters/orgCategories";

export default async function OrganizationsListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const category = param(sp, "category");
  const status = param(sp, "status");

  const where: Prisma.OrganizationWhereInput = {
    companyId: session.companyId,
    ...(category ? { categories: { some: { category: category as OrgCategory } } } : {}),
    ...(status ? { status: status as Status } : {}),
  };

  const organizations = await prisma.organization.findMany({
    where,
    include: { categories: true },
    orderBy: { name: "asc" },
  });

  const fields: FilterFieldDef[] = [
    {
      type: "select",
      name: "category",
      label: "Category",
      options: ORG_CATEGORIES.map((c) => ({ value: c, label: c.replaceAll("_", " ") })),
    },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["ACTIVE", "INVALID", "BLOCK"].map((s) => ({ value: s, label: s })),
    },
  ];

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

      <FilterPanel showDateRange={false} fields={fields} values={{ category, status }} />

      <SearchableTable
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "categories", label: "Categories" },
          { key: "status", label: "Status" },
        ]}
        rows={organizations.map((org): SearchableRow => {
          const categories = org.categories.map((c) => c.category.replaceAll("_", " ")).join(", ") || "—";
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
        emptyMessage="No organizations match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
