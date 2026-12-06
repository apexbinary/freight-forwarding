import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function OperationsContainersPage({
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
  const containerNo = param(sp, "containerNo");

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const where: Prisma.BookingContainerWhereInput = {
    booking: {
      companyId: session.companyId,
      ...(branchId ? { branchId } : {}),
      ...(clientOrgId ? { clientOrgId } : {}),
    },
    activities: { some: { activityDate: { gte: from, lte: to } } },
    ...(containerNo ? { containerNo: { contains: containerNo, mode: "insensitive" } } : {}),
  };

  const containers = await prisma.bookingContainer.findMany({
    where,
    include: {
      booking: { include: { clientOrg: true, branch: true } },
      containerType: true,
      activities: { orderBy: { activityDate: "desc" }, take: 1 },
    },
    orderBy: { id: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "containerNo", label: "Container No" },
  ];

  const rows: SearchableRow[] = containers.map((c) => {
    const refNo = c.booking.jobNo ?? c.booking.shipmentNo ?? c.booking.enquiryNo;
    const latest = c.activities[0]
      ? `${c.activities[0].activityType.replaceAll("_", " ")} — ${c.activities[0].activityDate.toLocaleDateString()}`
      : "—";
    return {
      key: c.id,
      search: [refNo, c.booking.clientOrg.name, c.containerNo, c.containerType?.isoCode, latest]
        .filter(Boolean)
        .join(" "),
      cells: {
        ref: (
          <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
            {refNo}
          </Link>
        ),
        client: c.booking.clientOrg.name,
        branch: <span className="text-text-dim">{c.booking.branch.name}</span>,
        containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
        type: <span className="text-text-dim">{c.containerType?.isoCode ?? "—"}</span>,
        pcs: <span className="text-text-dim">{c.pcs ?? "—"}</span>,
        latest: <span className="text-text-dim">{latest}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Operations</h1>
      <p className="mb-4 text-sm text-text-dim">
        Date Range filters by activity date (any logged activity within the range) — defaults to Today, like the
        rest of this app&apos;s list screens.
      </p>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          branchId,
          clientOrgId,
          containerNo,
        }}
      />

      <SearchableTable
        columns={[
          { key: "ref", label: "Job / Shipment No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "containerNo", label: "Container No" },
          { key: "type", label: "Type" },
          { key: "pcs", label: "Pcs" },
          { key: "latest", label: "Latest Activity" },
        ]}
        rows={rows}
        emptyMessage="No containers had activity in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
