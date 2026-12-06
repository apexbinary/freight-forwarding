import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function ContainerLoadListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const terminal = param(sp, "terminal");

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const where: Prisma.ContainerActivityWhereInput = {
    activityType: "EXPORT_CONTAINER_LOADING",
    activityDate: { gte: from, lte: to },
    bookingContainer: {
      booking: {
        companyId: session.companyId,
        ...(branchId ? { branchId } : {}),
        ...(clientOrgId ? { clientOrgId } : {}),
      },
    },
    ...(terminal ? { terminal: { contains: terminal, mode: "insensitive" } } : {}),
  };

  const activities = await prisma.containerActivity.findMany({
    where,
    include: {
      bookingContainer: {
        include: {
          containerType: true,
          booking: { include: { clientOrg: true, branch: true, vessel: true, voyage: true } },
        },
      },
    },
    orderBy: { activityDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "terminal", label: "Terminal" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Load List</h1>
      <p className="mb-4 text-sm text-text-dim">Containers loaded onto a vessel, most recent first.</p>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, clientOrgId, terminal }}
      />

      <SearchableTable
        columns={[
          { key: "ref", label: "Job / Shipment No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "containerNo", label: "Container No" },
          { key: "type", label: "Type" },
          { key: "vesselVoyage", label: "Vessel / Voyage" },
          { key: "terminal", label: "Terminal" },
          { key: "loadedDate", label: "Loaded Date" },
        ]}
        rows={activities.map((a): SearchableRow => {
          const c = a.bookingContainer;
          const b = c.booking;
          const refNo = b.jobNo ?? b.shipmentNo ?? b.enquiryNo;
          const vesselVoyage = `${b.vessel ? b.vessel.name : "—"} ${b.voyage ? `/ ${b.voyage.voyageNo}` : ""}`.trim();
          return {
            key: a.id,
            search: [refNo, b.clientOrg.name, c.containerNo, c.containerType?.isoCode, vesselVoyage, a.terminal]
              .filter(Boolean)
              .join(" "),
            cells: {
              ref: (
                <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
                  {refNo}
                </Link>
              ),
              client: b.clientOrg.name,
              branch: <span className="text-text-dim">{b.branch.name}</span>,
              containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
              type: <span className="text-text-dim">{c.containerType?.isoCode ?? "—"}</span>,
              vesselVoyage: <span className="text-text-dim">{vesselVoyage}</span>,
              terminal: <span className="text-text-dim">{a.terminal ?? "—"}</span>,
              loadedDate: <span className="text-text-dim">{a.activityDate.toLocaleDateString()}</span>,
            },
          };
        })}
        emptyMessage="No container loading activity in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
