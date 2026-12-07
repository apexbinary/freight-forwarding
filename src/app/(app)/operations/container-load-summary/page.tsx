import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const DEPARTMENT_OPTIONS = [
  { value: "LCL_EXPORT", label: "LCL EXPORT" },
  { value: "SEA_EXPORT_FCL", label: "SEA EXPORT FULL CONTAINER LOAD" },
];

type Group = {
  country: string;
  pod: string;
  localExpectedWeight: number;
  localExpectedVolume: number;
  localReceivedWeight: number;
  localReceivedVolume: number;
  transExpectedWeight: number;
  transExpectedVolume: number;
  transReceivedWeight: number;
  transReceivedVolume: number;
  plannedWeight: number;
  plannedVolume: number;
};

function emptyGroup(country: string, pod: string): Group {
  return {
    country,
    pod,
    localExpectedWeight: 0,
    localExpectedVolume: 0,
    localReceivedWeight: 0,
    localReceivedVolume: 0,
    transExpectedWeight: 0,
    transExpectedVolume: 0,
    transReceivedWeight: 0,
    transReceivedVolume: 0,
    plannedWeight: 0,
    plannedVolume: 0,
  };
}

export default async function ContainerLoadPlanSummaryPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const department = param(sp, "department");
  const podId = param(sp, "podId");

  const locations = await prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    podId: { not: null },
    ...(from || to
      ? {
          etd: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
          },
        }
      : {}),
    ...(department ? { department: department as Department } : {}),
    ...(podId ? { podId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { pod: { include: { country: true } }, containers: true },
  });

  const groups = new Map<string, Group>();
  for (const b of bookings) {
    if (!b.pod) continue;
    const key = b.podId!;
    const group = groups.get(key) ?? emptyGroup(b.pod.country.name, b.pod.name);

    for (const c of b.containers) {
      const weight = c.grossWeight ? Number(c.grossWeight) : 0;
      const volume = c.volume ? Number(c.volume) : 0;

      if (b.isTranshipment) {
        if (!c.unpackDate) {
          group.transExpectedWeight += weight;
          group.transExpectedVolume += volume;
        } else {
          group.transReceivedWeight += weight;
          group.transReceivedVolume += volume;
        }
      } else {
        if (b.shipmentStatus === "Booked") {
          group.localExpectedWeight += weight;
          group.localExpectedVolume += volume;
        } else if (b.shipmentStatus === "Received") {
          group.localReceivedWeight += weight;
          group.localReceivedVolume += volume;
        }
      }

      if (c.packDate) {
        group.plannedWeight += weight;
        group.plannedVolume += volume;
      }
    }

    groups.set(key, group);
  }

  const rows = Array.from(groups.values()).sort((a, b) => a.country.localeCompare(b.country) || a.pod.localeCompare(b.pod));

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "ETD From Date" },
    { type: "text", name: "to", label: "ETD To Date" },
    { type: "select", name: "department", label: "Department", options: DEPARTMENT_OPTIONS },
    { type: "select", name: "podId", label: "POD", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
  ];

  function fmt(n: number) {
    return n ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "—";
  }

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Load Plan Summary</h1>
      <p className="mb-4 text-sm text-text-dim">
        By Country / POD. Local Expected/Received come from shipment status; Transhipment Expected/Received come from
        the container&apos;s unpack date; Planned comes from the container&apos;s pack date.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, department, podId }} />

      <SearchableTable
        columns={[
          { key: "country", label: "Country" },
          { key: "pod", label: "POD" },
          { key: "localExpWeight", label: "Local Expected Weight", align: "right" },
          { key: "localExpVolume", label: "Local Expected Volume", align: "right" },
          { key: "localRecWeight", label: "Local Received Weight", align: "right" },
          { key: "localRecVolume", label: "Local Received Volume", align: "right" },
          { key: "transExpWeight", label: "Trans Expected Weight", align: "right" },
          { key: "transExpVolume", label: "Trans Expected Volume", align: "right" },
          { key: "transRecWeight", label: "Trans Received Weight", align: "right" },
          { key: "transRecVolume", label: "Trans Received Volume", align: "right" },
          { key: "totalExpWeight", label: "Total Expected Weight", align: "right" },
          { key: "totalExpVolume", label: "Total Expected Volume", align: "right" },
          { key: "totalRecWeight", label: "Total Received Weight", align: "right" },
          { key: "totalRecVolume", label: "Total Received Volume", align: "right" },
          { key: "totalWeight", label: "Total Weight", align: "right" },
          { key: "totalVolume", label: "Total Volume", align: "right" },
          { key: "plannedWeight", label: "Planned wgt", align: "right" },
          { key: "plannedVolume", label: "Planned vol", align: "right" },
        ]}
        rows={rows.map((g): SearchableRow => {
          const totalExpWeight = g.localExpectedWeight + g.transExpectedWeight;
          const totalExpVolume = g.localExpectedVolume + g.transExpectedVolume;
          const totalRecWeight = g.localReceivedWeight + g.transReceivedWeight;
          const totalRecVolume = g.localReceivedVolume + g.transReceivedVolume;
          return {
            key: `${g.country}-${g.pod}`,
            search: [g.country, g.pod].join(" "),
            cells: {
              country: g.country,
              pod: g.pod,
              localExpWeight: <span className="text-text-dim">{fmt(g.localExpectedWeight)}</span>,
              localExpVolume: <span className="text-text-dim">{fmt(g.localExpectedVolume)}</span>,
              localRecWeight: <span className="text-text-dim">{fmt(g.localReceivedWeight)}</span>,
              localRecVolume: <span className="text-text-dim">{fmt(g.localReceivedVolume)}</span>,
              transExpWeight: <span className="text-text-dim">{fmt(g.transExpectedWeight)}</span>,
              transExpVolume: <span className="text-text-dim">{fmt(g.transExpectedVolume)}</span>,
              transRecWeight: <span className="text-text-dim">{fmt(g.transReceivedWeight)}</span>,
              transRecVolume: <span className="text-text-dim">{fmt(g.transReceivedVolume)}</span>,
              totalExpWeight: <span className="text-text-dim">{fmt(totalExpWeight)}</span>,
              totalExpVolume: <span className="text-text-dim">{fmt(totalExpVolume)}</span>,
              totalRecWeight: <span className="text-text-dim">{fmt(totalRecWeight)}</span>,
              totalRecVolume: <span className="text-text-dim">{fmt(totalRecVolume)}</span>,
              totalWeight: <span className="font-medium text-text">{fmt(totalExpWeight + totalRecWeight)}</span>,
              totalVolume: <span className="font-medium text-text">{fmt(totalExpVolume + totalRecVolume)}</span>,
              plannedWeight: <span className="text-text-dim">{fmt(g.plannedWeight)}</span>,
              plannedVolume: <span className="text-text-dim">{fmt(g.plannedVolume)}</span>,
            },
          };
        })}
        emptyMessage="No bookings with a POD match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
