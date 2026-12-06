import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function CartingByPodPage({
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
    activityType: "CARTING",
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
    include: { bookingContainer: { include: { booking: { include: { pod: true } } } } },
  });

  const groups = new Map<string, { podLabel: string; count: number }>();
  for (const a of activities) {
    const pod = a.bookingContainer.booking.pod;
    const key = pod ? pod.id : "unknown";
    const podLabel = pod ? `${pod.code} — ${pod.name}` : "Unspecified POD";
    const existing = groups.get(key) ?? { podLabel, count: 0 };
    existing.count += 1;
    groups.set(key, existing);
  }

  const rows = Array.from(groups.values()).sort((a, b) => b.count - a.count);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Sector/POD Wise Carting Report</h1>
      <p className="mb-4 text-sm text-text-dim">Carting activity counts grouped by Port of Discharge.</p>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, clientOrgId }}
      />

      <SearchableTable
        columns={[
          { key: "pod", label: "POD" },
          { key: "count", label: "Carting Activities" },
        ]}
        rows={rows.map((r): SearchableRow => ({
          key: r.podLabel,
          search: r.podLabel,
          cells: { pod: r.podLabel, count: <span className="text-text-dim">{r.count}</span> },
        }))}
        emptyMessage="No carting activity in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
