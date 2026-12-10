import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";

// Read-only cross-entity view, same tier-4 pattern as Attachments Search /
// Contacts Search — Fresa's own "Address Search" has no Create either, it
// just surfaces address rows owned by Organization (the only master that
// currently has an Addresses child table).
export default async function AddressSearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) notFound();

  const sp = await searchParams;
  const type = param(sp, "type");

  const rows = await prisma.organizationAddress.findMany({
    where: {
      organization: { companyId: session.companyId },
      ...(type ? { type } : {}),
    },
    include: { organization: { include: { port: true } }, country: true, city: true },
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
      <h1 className="mb-1 text-lg font-semibold text-text">Address Search</h1>
      <p className="mb-4 text-sm text-text-dim">
        To maintain address details for all the master address wherever we need such as area, building no, street
        and type of address (Head Office, Branch Office). Read-only — addresses are managed from the owning
        Organization record.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ type }} />

      <SearchableTable
        columns={[
          { key: "tableName", label: "Table Name" },
          { key: "name", label: "Name" },
          { key: "type", label: "Type" },
          { key: "status", label: "Status" },
          { key: "address", label: "Address" },
          { key: "phone", label: "Phone" },
          { key: "email", label: "Email" },
          { key: "countryName", label: "Country Name" },
          { key: "portName", label: "Port Name" },
        ]}
        rows={rows.map((a): SearchableRow => {
          const address = [a.line1, a.line2, a.city?.name, a.stateCode, a.pinCode].filter(Boolean).join(", ");
          return {
            key: a.id,
            search: [a.organization.name, a.type, address, a.organization.phone, a.organization.email].filter(Boolean).join(" "),
            cells: {
              tableName: <span className="text-text-dim">Organization</span>,
              name: a.organization.name,
              type: <span className="text-text-dim">{a.type}</span>,
              status: <span className="text-text-dim">{a.organization.status}</span>,
              address: <span className="text-text-dim">{address || "—"}</span>,
              phone: <span className="text-text-dim">{a.organization.phone ?? "—"}</span>,
              email: <span className="text-text-dim">{a.organization.email ?? "—"}</span>,
              countryName: <span className="text-text-dim">{a.country?.name ?? "—"}</span>,
              portName: <span className="text-text-dim">{a.organization.port?.name ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No addresses match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
