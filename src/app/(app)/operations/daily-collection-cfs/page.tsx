import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function DailyCollectionCfsPage({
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
    activityDate: { gte: from, lte: to },
    terminal: terminal ? { contains: terminal, mode: "insensitive" } : { not: null },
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
      bookingContainer: { include: { booking: { include: { clientOrg: true, branch: true } } } },
    },
    orderBy: { terminal: "asc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "terminal", label: "Terminal / CFS" },
  ];

  const rows: SearchableRow[] = activities.map((a) => {
    const c = a.bookingContainer;
    const b = c.booking;
    const refNo = b.jobNo ?? b.shipmentNo ?? b.enquiryNo;
    const terminalLabel = a.terminal ?? "Unspecified";
    const activity = a.activityType.replaceAll("_", " ");
    return {
      key: a.id,
      search: [refNo, b.clientOrg.name, c.containerNo, terminalLabel, activity].filter(Boolean).join(" "),
      cells: {
        ref: (
          <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
            {refNo}
          </Link>
        ),
        client: b.clientOrg.name,
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
        terminal: <span className="text-text-dim">{terminalLabel}</span>,
        activity: <span className="text-text-dim">{activity}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Daily Collection Report - CFS</h1>
      <p className="mb-4 text-sm text-text-dim">
        Container activity at each CFS/terminal — defaults to Today like the rest of this app&apos;s list screens;
        widen the Date Range to see other days.
      </p>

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
          { key: "terminal", label: "Terminal" },
          { key: "activity", label: "Activity" },
        ]}
        rows={rows}
        emptyMessage="No activity in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
