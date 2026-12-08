import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D1 "Airlinewise Shipment Count" (page
// 854). Airline = the booking's existing carrierOrg, reused generically for
// AIR departments (same convention as the Enquiry wizard's Airline field).
export default async function AirlinewiseShipmentCountPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    department: department ? (department as Department) : { in: ["AIR_EXPORT", "AIR_IMPORT"] },
    jobDate: { gte: from, lte: to },
    carrierOrgId: { not: null },
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { carrierOrg: true, containers: true },
  });

  const byAirline = new Map<string, { name: string; code: string; count: number; weight: number }>();
  for (const b of bookings) {
    if (!b.carrierOrg) continue;
    const weight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
    const entry = byAirline.get(b.carrierOrg.id) ?? { name: b.carrierOrg.name, code: b.carrierOrg.code, count: 0, weight: 0 };
    entry.count += 1;
    entry.weight += weight;
    byAirline.set(b.carrierOrg.id, entry);
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "department", label: "Department", options: [{ value: "AIR_EXPORT", label: "AIR EXPORT" }, { value: "AIR_IMPORT", label: "AIR IMPORT" }] },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Airlinewise Shipment Count</h1>
      <p className="mb-4 text-sm text-text-dim">Shipment count and gross weight per airline.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), department }} />

      <SearchableTable
        columns={[
          { key: "name", label: "Airline Name" },
          { key: "code", label: "Airline Code" },
          { key: "count", label: "Shipment Count", align: "right" },
          { key: "weight", label: "Gross Weight", align: "right" },
        ]}
        rows={[...byAirline.values()].map((a): SearchableRow => ({
          key: a.code,
          search: [a.name, a.code].join(" "),
          cells: {
            name: a.name,
            code: <span className="text-text-dim">{a.code}</span>,
            count: <span className="text-text-dim">{a.count}</span>,
            weight: <span className="text-text-dim">{a.weight.toFixed(2)}</span>,
          },
        }))}
        emptyMessage="No air jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
