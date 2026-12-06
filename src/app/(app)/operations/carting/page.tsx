import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function CartingListPage({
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
  const containerNo = param(sp, "containerNo");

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
      ...(containerNo ? { containerNo: { contains: containerNo, mode: "insensitive" } } : {}),
    },
    ...(terminal ? { terminal: { contains: terminal, mode: "insensitive" } } : {}),
  };

  const activities = await prisma.containerActivity.findMany({
    where,
    include: {
      bookingContainer: { include: { booking: { include: { clientOrg: true, branch: true, pod: true } }, containerType: true } },
    },
    orderBy: { activityDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "terminal", label: "Terminal / CFS" },
    { type: "text", name: "containerNo", label: "Container No" },
  ];

  const rows: SearchableRow[] = activities.map((a) => {
    const c = a.bookingContainer;
    const b = c.booking;
    const refNo = b.jobNo ?? b.shipmentNo ?? b.enquiryNo;
    const podLabel = b.pod ? `${b.pod.code} — ${b.pod.name}` : "—";
    return {
      key: a.id,
      search: [refNo, b.clientOrg.name, c.containerNo, podLabel, a.terminal, a.remarks].filter(Boolean).join(" "),
      cells: {
        ref: (
          <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
            {refNo}
          </Link>
        ),
        client: b.clientOrg.name,
        branch: <span className="text-text-dim">{b.branch.name}</span>,
        containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
        pod: <span className="text-text-dim">{podLabel}</span>,
        terminal: <span className="text-text-dim">{a.terminal ?? "—"}</span>,
        date: <span className="text-text-dim">{a.activityDate.toLocaleDateString()}</span>,
        remarks: <span className="text-text-dim">{a.remarks ?? "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Carting</h1>
      <p className="mb-4 text-sm text-text-dim">Cargo/container movements by truck to and from the port or CFS.</p>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          branchId,
          clientOrgId,
          terminal,
          containerNo,
        }}
      />

      <SearchableTable
        columns={[
          { key: "ref", label: "Job / Shipment No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "containerNo", label: "Container No" },
          { key: "pod", label: "POD" },
          { key: "terminal", label: "Terminal / CFS" },
          { key: "date", label: "Date" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={rows}
        emptyMessage="No carting activity in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
