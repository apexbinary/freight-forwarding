import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D16 "Sailing Followup" (page 875).
export default async function SailingFollowupPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const clientOrgId = param(sp, "clientOrgId");
  const jobNo = param(sp, "jobNo");

  const clients = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobDate: { gte: from, lte: to },
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, pol: true, pod: true, vessel: true, voyage: true },
    orderBy: { etd: "asc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "jobNo", label: "Job No" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Sailing Followup</h1>
      <p className="mb-4 text-sm text-text-dim">ETD/ETA and routing per job.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), clientOrgId, jobNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "jobDate", label: "Job Date" },
          { key: "client", label: "Client" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
          { key: "vessel", label: "Vessel" },
          { key: "voyage", label: "Voyage" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.clientOrg.name].filter(Boolean).join(" "),
          cells: {
            jobNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? b.shipmentNo ?? b.enquiryNo}</Link>
            ),
            jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
            client: b.clientOrg.name,
            etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
            eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
            origin: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
            destination: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
            vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
            voyage: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
          },
        }))}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
