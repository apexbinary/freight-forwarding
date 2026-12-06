import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function ContainerLoadPlanSummaryPage({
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
  };

  const activities = await prisma.containerActivity.findMany({
    where,
    include: {
      bookingContainer: { include: { containerType: true, booking: { include: { vessel: true, voyage: true } } } },
    },
  });

  const groups = new Map<string, { label: string; containers: number; teu: number }>();
  for (const a of activities) {
    const b = a.bookingContainer.booking;
    const key = b.vesselId && b.voyageId ? `${b.vesselId}-${b.voyageId}` : "unassigned";
    const label = b.vessel && b.voyage ? `${b.vessel.name} / ${b.voyage.voyageNo}` : "No vessel/voyage assigned";
    const teu = Number(a.bookingContainer.containerType?.teu ?? 0);
    const existing = groups.get(key) ?? { label, containers: 0, teu: 0 };
    existing.containers += 1;
    existing.teu += teu;
    groups.set(key, existing);
  }

  const rows = Array.from(groups.values()).sort((a, b) => b.containers - a.containers);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Load Plan Summary</h1>
      <p className="mb-4 text-sm text-text-dim">Loaded containers rolled up by vessel/voyage.</p>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, clientOrgId }}
      />

      <SearchableTable
        columns={[
          { key: "label", label: "Vessel / Voyage" },
          { key: "containers", label: "Containers" },
          { key: "teu", label: "TEU" },
        ]}
        rows={rows.map((r): SearchableRow => ({
          key: r.label,
          search: r.label,
          cells: {
            label: r.label,
            containers: <span className="text-text-dim">{r.containers}</span>,
            teu: <span className="text-text-dim">{r.teu.toFixed(2)}</span>,
          },
        }))}
        emptyMessage="No container loading activity in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
