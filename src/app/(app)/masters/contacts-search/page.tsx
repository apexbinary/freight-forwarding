import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";

// Read-only cross-entity view over Organization's Contacts child table —
// same tier-4 pattern as Address Search / Attachments Search.
export default async function ContactsSearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) notFound();

  const sp = await searchParams;
  const type = param(sp, "type");

  const rows = await prisma.organizationContact.findMany({
    where: {
      organization: { companyId: session.companyId },
      ...(type === "PRIMARY" ? { isPrimary: true } : type === "SECONDARY" ? { isPrimary: false } : {}),
    },
    include: { organization: { include: { country: true, city: true } } },
    orderBy: { organization: { name: "asc" } },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    {
      type: "select",
      name: "type",
      label: "Type",
      options: ["PRIMARY", "SECONDARY"].map((t) => ({ value: t, label: t })),
    },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Contacts Search</h1>
      <p className="mb-4 text-sm text-text-dim">
        To maintain contacts details for all the master&apos;s contacts wherever we need such as contact name,
        designation, category and etc. Read-only — contacts are managed from the owning Organization record.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ type }} />

      <SearchableTable
        columns={[
          { key: "orgCode", label: "Organization Code" },
          { key: "orgName", label: "Organization Name" },
          { key: "name", label: "Name" },
          { key: "designation", label: "Designation" },
          { key: "type", label: "Type" },
          { key: "status", label: "Status" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
          { key: "mobile", label: "Mobile" },
          { key: "city", label: "City" },
          { key: "country", label: "Country" },
        ]}
        rows={rows.map((c): SearchableRow => {
          const type = c.isPrimary ? "PRIMARY" : "SECONDARY";
          return {
            key: c.id,
            search: [c.organization.name, c.name, c.designation, c.email, c.phone, c.mobile].filter(Boolean).join(" "),
            cells: {
              orgCode: <span className="text-text-dim">{c.organization.code}</span>,
              orgName: c.organization.name,
              name: c.name,
              designation: <span className="text-text-dim">{c.designation ?? "—"}</span>,
              type: <span className="text-text-dim">{type}</span>,
              status: <span className="text-text-dim">{c.organization.status}</span>,
              email: <span className="text-text-dim">{c.email ?? "—"}</span>,
              phone: <span className="text-text-dim">{c.phone ?? "—"}</span>,
              mobile: <span className="text-text-dim">{c.mobile ?? "—"}</span>,
              city: <span className="text-text-dim">{c.organization.city?.name ?? "—"}</span>,
              country: <span className="text-text-dim">{c.organization.country?.name ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No contacts match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
