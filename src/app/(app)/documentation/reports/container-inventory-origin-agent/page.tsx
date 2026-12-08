import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D5 "Container Inventory Based On Origin
// Agent" (page 862). The reference report correlates an import container's
// eventual re-export (free days, detention, empty-return) — this clone has
// no concept of linking one physical container across an import job and a
// later export job, so this is heavily simplified to the import leg only;
// export-side and detention columns are kept (matching the confirmed spec)
// but always "—".
export default async function ContainerInventoryOriginAgentPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const carrierAgentOrgId = param(sp, "carrierAgentOrgId");

  const agents = await prisma.organization.findMany({
    where: { companyId: session.companyId, categories: { some: { category: "ORIGIN_AGENT" } } },
    orderBy: { name: "asc" },
  });

  const where: Prisma.BookingContainerWhereInput = {
    booking: {
      companyId: session.companyId,
      department: { in: ["SEA_IMPORT_FCL", "LCL_IMPORT", "AIR_IMPORT"] },
      jobDate: { gte: from, lte: to },
      ...(carrierAgentOrgId ? { carrierAgentOrgId } : {}),
    },
  };

  const containers = await prisma.bookingContainer.findMany({
    where,
    include: { booking: { include: { pol: true, pod: true, vessel: true, voyage: true, carrierAgentOrg: true } }, containerType: true },
    orderBy: { booking: { jobDate: "desc" } },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "carrierAgentOrgId", label: "Overseas Agent", options: agents.map((a) => ({ value: a.id, label: a.name })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Inventory Based On Origin Agent</h1>
      <p className="mb-4 text-sm text-text-dim">Import container inventory by overseas agent (import leg only — see in-page note).</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), carrierAgentOrgId }} />

      <SearchableTable
        columns={[
          { key: "type", label: "Container Type" },
          { key: "importJob", label: "Import Job" },
          { key: "importJobDate", label: "Import Job Date" },
          { key: "containerNo", label: "Container No" },
          { key: "importBl", label: "Import BL No." },
          { key: "importPol", label: "Import POL" },
          { key: "importPod", label: "Import POD" },
          { key: "freeDays", label: "Free Days" },
          { key: "dischargeDate", label: "Discharge Date" },
          { key: "doDate", label: "Do Date" },
          { key: "exportJob", label: "Export Job No." },
          { key: "overseasAgent", label: "Overseas Agent" },
        ]}
        rows={containers.map((c): SearchableRow => {
          const b = c.booking;
          return {
            key: c.id,
            search: [b.jobNo, c.containerNo, b.hblNo].filter(Boolean).join(" "),
            cells: {
              type: <span className="text-text-dim">{c.containerType?.isoCode ?? "—"}</span>,
              importJob: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.jobNo ?? "—"}
                </Link>
              ),
              importJobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
              importBl: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              importPol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
              importPod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
              freeDays: <span className="text-text-dim">—</span>,
              dischargeDate: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
              doDate: <span className="text-text-dim">{b.doDate ? b.doDate.toLocaleDateString() : "—"}</span>,
              exportJob: <span className="text-text-dim">—</span>,
              overseasAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No import containers match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
