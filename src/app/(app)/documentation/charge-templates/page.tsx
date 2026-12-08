import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { ChargeTemplateModal } from "@/components/documentation/ChargeTemplateModal";
import { createChargeTemplate } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md D7 "Charge Template List" — a 4th
// rate-card variant (alongside Online Tariff/Rate Charges/Organization
// Standard Charges). This clone builds the template CRUD + a manual
// "Apply to Booking" action (see the Costing tab), not automatic pull-in
// everywhere the real app offers it during Enquiry/Shipment/Job/Quote
// generation.
export default async function ChargeTemplatesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const name = param(sp, "name");
  const clientOrgId = param(sp, "clientOrgId");

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const where: Prisma.ChargeTemplateWhereInput = {
    companyId: session.companyId,
    ...(branchId ? { branchId } : {}),
    ...(name ? { name: { contains: name, mode: "insensitive" } } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
  };

  const templates = await prisma.chargeTemplate.findMany({
    where,
    include: { branch: true, clientOrg: true, lines: true },
    orderBy: { name: "asc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "text", name: "name", label: "Template Name" },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Charge Template List</h1>
        <ChargeTemplateModal
          mode="create"
          action={createChargeTemplate}
          triggerLabel="Create"
          triggerClassName="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
          branches={branches.map((b) => ({ value: b.id, label: b.name }))}
          clients={clients.map((c) => ({ value: c.id, label: c.name }))}
        />
      </div>

      <FilterPanel showDateRange={false} fields={fields} values={{ branchId, name, clientOrgId }} />

      <SearchableTable
        columns={[
          { key: "name", label: "Template Name" },
          { key: "branch", label: "Branch" },
          { key: "client", label: "Client" },
          { key: "lines", label: "Charge Lines" },
          { key: "status", label: "Status" },
        ]}
        rows={templates.map((t): SearchableRow => ({
          key: t.id,
          search: [t.name, t.clientOrg?.name].filter(Boolean).join(" "),
          cells: {
            name: (
              <Link href={`/documentation/charge-templates/${t.id}`} className="text-accent hover:underline">
                {t.name}
              </Link>
            ),
            branch: <span className="text-text-dim">{t.branch?.name ?? "—"}</span>,
            client: <span className="text-text-dim">{t.clientOrg?.name ?? "—"}</span>,
            lines: <span className="text-text-dim">{t.lines.length}</span>,
            status: <span className="text-text-dim">{t.status}</span>,
          },
        }))}
        emptyMessage="No charge templates yet."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
