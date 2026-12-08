import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D15 "Pending DO Report" (page 873) —
// import jobs whose delivery order (doDate) is still pending.
export default async function PendingDoPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const clientOrgId = param(sp, "clientOrgId");

  const clients = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    department: { in: ["AIR_IMPORT", "LCL_IMPORT", "SEA_IMPORT_FCL"] },
    jobNo: { not: null },
    doDate: null,
    jobDate: { gte: from, lte: to },
    ...(clientOrgId ? { clientOrgId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, pol: true, pod: true, vessel: true },
    orderBy: { jobDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Pending DO Report</h1>
      <p className="mb-4 text-sm text-text-dim">Import jobs with delivery order still pending.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), clientOrgId }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "subjobNo", label: "Subjob No" },
          { key: "jobDate", label: "Job Date" },
          { key: "blNo", label: "B/L No" },
          { key: "blDate", label: "B/L Date" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "polName", label: "POL Name" },
          { key: "podName", label: "POD Name" },
          { key: "vessel", label: "Vessel / Flight Name" },
          { key: "voyage", label: "Vessel / Flight No" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.clientOrg.name, b.hblNo].filter(Boolean).join(" "),
          cells: {
            jobNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo}</Link>
            ),
            subjobNo: <span className="text-text-dim">—</span>,
            jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
            blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
            blDate: <span className="text-text-dim">{b.hblDate ? b.hblDate.toLocaleDateString() : "—"}</span>,
            client: b.clientOrg.name,
            department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
            polName: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
            podName: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
            vessel: <span className="text-text-dim">{b.vessel?.name ?? b.flightName ?? "—"}</span>,
            voyage: <span className="text-text-dim">{b.flightNo ?? "—"}</span>,
          },
        }))}
        emptyMessage="No pending DOs match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
