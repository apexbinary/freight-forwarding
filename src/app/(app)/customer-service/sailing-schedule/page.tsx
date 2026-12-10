import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { SailingScheduleModal } from "@/components/customer-service/SailingScheduleModal";
import { createSailingSchedule } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md "Sailing Schedule" (`SSD_LIST`, "Sailing
// Schedule List") — the reference search over a wide date range returned no
// rows, so result columns weren't confirmed with data; the column set below
// is built from the confirmed Create/Edit dialog's own fields instead.
export default async function SailingSchedulePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const etdFrom = param(sp, "etdFrom");
  const etdTo = param(sp, "etdTo");
  const carrierOrgId = param(sp, "carrierOrgId");
  const vesselId = param(sp, "vesselId");
  const voyageNo = param(sp, "voyageNo");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");

  const [vessels, carriers, locations] = await Promise.all([
    prisma.vessel.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CARRIER" } } },
      orderBy: { name: "asc" },
    }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.SailingScheduleWhereInput = {
    companyId: session.companyId,
    ...(etdFrom || etdTo
      ? { polEtd: { gte: etdFrom ? new Date(etdFrom) : undefined, lte: etdTo ? new Date(`${etdTo}T23:59:59.999`) : undefined } }
      : {}),
    ...(carrierOrgId ? { carrierOrgId } : {}),
    ...(vesselId ? { vesselId } : {}),
    ...(voyageNo ? { voyageNo: { contains: voyageNo, mode: "insensitive" } } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
  };

  const schedules = await prisma.sailingSchedule.findMany({
    where,
    include: { vessel: true, carrierOrg: true, pol: true, pod: true },
    orderBy: { createdAt: "desc" },
  });

  const canCreate = hasPermission(session, "CUSTOMER_SERVICE", "create");

  const fields: FilterFieldDef[] = [
    { type: "text", name: "etdFrom", label: "ETD From Date" },
    { type: "text", name: "etdTo", label: "ETD To Date" },
    { type: "select", name: "carrierOrgId", label: "Carrier", options: carriers.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "vesselId", label: "Vessel Name", options: vessels.map((v) => ({ value: v.id, label: v.name })) },
    { type: "text", name: "voyageNo", label: "Sailing No." },
    { type: "select", name: "polId", label: "POL", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "POD", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Sailing Schedule</h1>
        {canCreate && (
          <SailingScheduleModal
            action={createSailingSchedule}
            vessels={vessels.map((v) => ({ value: v.id, label: v.name }))}
            carriers={carriers.map((c) => ({ value: c.id, label: c.name }))}
            locations={locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` }))}
          />
        )}
      </div>

      <FilterPanel showDateRange={false} fields={fields} values={{ etdFrom, etdTo, carrierOrgId, vesselId, voyageNo, polId, podId }} />

      <SearchableTable
        columns={[
          { key: "vessel", label: "Vessel" },
          { key: "voyageNo", label: "Voyage No" },
          { key: "carrier", label: "Carrier" },
          { key: "pol", label: "POL" },
          { key: "polEtd", label: "POL ETD" },
          { key: "polEta", label: "POL ETA" },
          { key: "cutoff", label: "Cutoff" },
          { key: "pod", label: "POD" },
          { key: "podEta", label: "POD ETA" },
          { key: "transitTime", label: "Transit Time" },
          { key: "category", label: "Category" },
          { key: "publishWeb", label: "Publish Web" },
          { key: "status", label: "Status" },
        ]}
        rows={schedules.map((s): SearchableRow => {
          const category = [s.categoryFcl && "FCL", s.categoryLcl && "LCL", s.categoryCoload && "COLOAD"].filter(Boolean).join(", ");
          return {
            key: s.id,
            search: [s.vessel?.name, s.voyageNo, s.carrierOrg?.name, s.pol?.code, s.pod?.code].filter(Boolean).join(" "),
            cells: {
              vessel: s.vessel?.name ?? "—",
              voyageNo: <span className="text-text-dim">{s.voyageNo ?? "—"}</span>,
              carrier: <span className="text-text-dim">{s.carrierOrg?.name ?? "—"}</span>,
              pol: <span className="text-text-dim">{s.pol?.code ?? "—"}</span>,
              polEtd: <span className="text-text-dim">{s.polEtd?.toISOString().slice(0, 10) ?? "—"}</span>,
              polEta: <span className="text-text-dim">{s.polEta?.toISOString().slice(0, 10) ?? "—"}</span>,
              cutoff: <span className="text-text-dim">{s.cutoff?.toISOString().slice(0, 10) ?? "—"}</span>,
              pod: <span className="text-text-dim">{s.pod?.code ?? "—"}</span>,
              podEta: <span className="text-text-dim">{s.podEta?.toISOString().slice(0, 10) ?? "—"}</span>,
              transitTime: <span className="text-text-dim">{s.transitTime ?? "—"}</span>,
              category: <span className="text-text-dim">{category || "—"}</span>,
              publishWeb: <span className="text-text-dim">{s.isPublishWeb ? "Yes" : "No"}</span>,
              status: <span className="text-text-dim">{s.status}</span>,
            },
          };
        })}
        emptyMessage="No sailing schedules match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
