import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";

const METHODS = [
  { value: "DAYS", label: "Number of Days" },
  { value: "SHIPMENTS", label: "Number of Shipments Slippage %" },
  { value: "REVENUE", label: "Client Revenue Slippage %" },
] as const;

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

// 04 Reports-Sales "Lost Client Report" — 3 confirmed calculation
// methods, each with precise help-text definitions on the reference
// screen:
// - Number of Days: shipments in range whose client hasn't shipped
//   again in the given number of days since.
// - Number of Shipments: % drop in shipment count vs. the previous
//   equal-length period.
// - Client Revenue Slippage %: % drop in revenue vs. the previous
//   equal-length period.
// The live screen's numeric field is relabeled per method ("No. of
// Days" confirmed for the Days method); the Shipments/Revenue methods'
// exact field label wasn't re-confirmed, so this reuses the same field
// as a percentage threshold for both, matching the help text's own
// wording.
export default async function LostClientReportPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const salesPersonId = param(sp, "salesPersonId");
  const method = (METHODS.some((m) => m.value === param(sp, "method")) ? param(sp, "method") : "DAYS") as (typeof METHODS)[number]["value"];
  const value = Number(param(sp, "value") ?? (method === "DAYS" ? "30" : "30"));

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const bookingWhere = {
    companyId: session.companyId,
    shipmentNo: { not: null as string | null },
    shipmentDate: { gte: from, lte: to },
    ...(salesPersonId ? { salesPersonId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where: bookingWhere,
    include: { clientOrg: { include: { categories: true, country: true, port: true, organizationGroup: true } }, salesPerson: true, branch: true, charges: true },
  });

  let lostOrgIds = new Set<string>();

  if (method === "DAYS") {
    // Clients whose most recent shipment in range is more than `value`
    // days before the range's own end date.
    const lastShipmentByOrg = new Map<string, Date>();
    for (const b of bookings) {
      const existing = lastShipmentByOrg.get(b.clientOrgId);
      if (!existing || b.shipmentDate! > existing) lastShipmentByOrg.set(b.clientOrgId, b.shipmentDate!);
    }
    for (const [orgId, lastDate] of lastShipmentByOrg) {
      const daysSince = (to.getTime() - lastDate.getTime()) / 86400000;
      if (daysSince >= value) lostOrgIds.add(orgId);
    }
  } else {
    // Compare the selected range against the immediately preceding
    // equal-length period.
    const rangeMs = to.getTime() - from.getTime();
    const prevFrom = new Date(from.getTime() - rangeMs);
    const prevTo = new Date(from.getTime() - 1);
    const prevBookings = await prisma.booking.findMany({
      where: { ...bookingWhere, shipmentDate: { gte: prevFrom, lte: prevTo } },
      include: { charges: true },
    });

    const currentByOrg = new Map<string, { count: number; revenue: number }>();
    for (const b of bookings) {
      const e = currentByOrg.get(b.clientOrgId) ?? { count: 0, revenue: 0 };
      e.count += 1;
      e.revenue += sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
      currentByOrg.set(b.clientOrgId, e);
    }
    const prevByOrg = new Map<string, { count: number; revenue: number }>();
    for (const b of prevBookings) {
      const e = prevByOrg.get(b.clientOrgId) ?? { count: 0, revenue: 0 };
      e.count += 1;
      e.revenue += sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
      prevByOrg.set(b.clientOrgId, e);
    }

    for (const [orgId, prev] of prevByOrg) {
      const curr = currentByOrg.get(orgId) ?? { count: 0, revenue: 0 };
      const prevMetric = method === "SHIPMENTS" ? prev.count : prev.revenue;
      const currMetric = method === "SHIPMENTS" ? curr.count : curr.revenue;
      if (prevMetric <= 0) continue;
      const dropPct = ((prevMetric - currMetric) / prevMetric) * 100;
      if (dropPct >= value) lostOrgIds.add(orgId);
    }
  }

  const latestBookingByOrg = new Map<string, (typeof bookings)[number]>();
  for (const b of bookings) {
    if (!lostOrgIds.has(b.clientOrgId)) continue;
    const existing = latestBookingByOrg.get(b.clientOrgId);
    if (!existing || b.shipmentDate! > existing.shipmentDate!) latestBookingByOrg.set(b.clientOrgId, b);
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "method", label: "Lost based on", options: METHODS.map((m) => ({ value: m.value, label: m.label })) },
    { type: "text", name: "value", label: method === "DAYS" ? "No. of Days" : "Percentage" },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Lost Client Report</h1>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), salesPersonId, method, value: String(value) }}
      />

      <SearchableTable
        columns={[
          { key: "name", label: "Name" },
          { key: "type", label: "Type" },
          { key: "categories", label: "Categories" },
          { key: "branch", label: "Branch" },
          { key: "lastShipmentDate", label: "Last Shipment Date" },
          { key: "portCode", label: "Port Code" },
          { key: "country", label: "Country" },
          { key: "website", label: "Website" },
          { key: "phone", label: "Phone" },
          { key: "area", label: "Area" },
          { key: "salesperson", label: "Salesperson" },
          { key: "remarks", label: "Remarks" },
          { key: "groupName", label: "Group Name" },
        ]}
        rows={Array.from(latestBookingByOrg.values()).map((b): SearchableRow => {
          const org = b.clientOrg;
          const categories = org.categories.map((c) => c.category).join(", ");
          return {
            key: org.id,
            search: org.name,
            cells: {
              name: org.name,
              type: <span className="text-text-dim">{org.primaryType ?? "—"}</span>,
              categories: <span className="text-text-dim">{categories || "—"}</span>,
              branch: <span className="text-text-dim">{b.branch.name}</span>,
              lastShipmentDate: <span className="text-text-dim">{b.shipmentDate!.toLocaleDateString()}</span>,
              portCode: <span className="text-text-dim">{org.port?.code ?? "—"}</span>,
              country: <span className="text-text-dim">{org.country?.name ?? "—"}</span>,
              website: <span className="text-text-dim">{org.website ?? "—"}</span>,
              phone: <span className="text-text-dim">{org.phone ?? "—"}</span>,
              area: <span className="text-text-dim">{org.territory ?? "—"}</span>,
              salesperson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
              remarks: <span className="text-text-dim">{org.remarks ?? "—"}</span>,
              groupName: <span className="text-text-dim">{org.organizationGroup?.name ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No lost clients match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
