import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D10 "Load List for Vessel" (page 872).
export default async function LoadListVesselPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const vesselId = param(sp, "vesselId");
  const carrierOrgId = param(sp, "carrierOrgId");
  const jobNo = param(sp, "jobNo");

  const [vessels, carriers] = await Promise.all([
    prisma.vessel.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId, categories: { some: { category: "CARRIER" } } }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    etd: { gte: from, lte: to },
    ...(vesselId ? { vesselId } : {}),
    ...(carrierOrgId ? { carrierOrgId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { pod: true, vessel: true, voyage: true, carrierOrg: true, carrierAgentOrg: true },
    orderBy: { etd: "asc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "vesselId", label: "Vessel", options: vessels.map((v) => ({ value: v.id, label: v.name })) },
    { type: "select", name: "carrierOrgId", label: "Carrier", options: carriers.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobNo", label: "Job No" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Load List for Vessel</h1>
      <p className="mb-4 text-sm text-text-dim">Jobs loaded onto a vessel.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), vesselId, carrierOrgId, jobNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "jobDate", label: "Job Date" },
          { key: "jobStatus", label: "Job Status" },
          { key: "mblNo", label: "MBL No" },
          { key: "destination", label: "Destination" },
          { key: "agent", label: "Agent" },
          { key: "etd", label: "ETD" },
          { key: "vessel", label: "Vessel" },
          { key: "voyageNo", label: "Voyage No" },
          { key: "carrier", label: "Carrier" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.mblNo].filter(Boolean).join(" "),
          cells: {
            jobNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo}</Link>
            ),
            jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
            jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
            mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
            destination: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
            agent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
            etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
            vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
            voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
            carrier: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
          },
        }))}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
