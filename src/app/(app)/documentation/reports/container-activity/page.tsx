import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D4 "Container Activity List" (page
// 853/856, 31 confirmed columns). Several confirmed columns (CMR, RPT,
// Truck Way No., Reach Final Dest, Consignee Address, Actual Seal, Truck
// No./Type, Driver Name, Sail, Exit Date, Shipped On Board) track road-
// haulage/customs-transit detail this clone's schema doesn't model at all
// — kept as columns (matching the confirmed spec) but always "—" rather
// than dropped or faked.
export default async function ContainerActivityPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));

  const where: Prisma.BookingContainerWhereInput = {
    booking: { companyId: session.companyId, jobDate: { gte: from, lte: to } },
  };

  const containers = await prisma.bookingContainer.findMany({
    where,
    include: {
      booking: { include: { pol: true, pod: true, placeOfDelivery: true, vessel: true, carrierOrg: true, carrierAgentOrg: true, clientOrg: true } },
      commodity: true,
    },
    orderBy: { booking: { jobDate: "desc" } },
    take: 200,
  });

  const fields: FilterFieldDef[] = [];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Activity List</h1>
      <p className="mb-4 text-sm text-text-dim">Container-level activity/location detail per job.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to") }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No." },
          { key: "subjobNo", label: "Subjob No." },
          { key: "vesselNo", label: "Vessel No." },
          { key: "polCode", label: "POL Code" },
          { key: "podCode", label: "POD Code" },
          { key: "cmr", label: "CMR" },
          { key: "rpt", label: "RPT" },
          { key: "truckWayNo", label: "Truck Way No." },
          { key: "reachFinalDest", label: "Reach Final Dest" },
          { key: "jobDate", label: "Job date" },
          { key: "podEta", label: "POD ETA" },
          { key: "consigneeAddress", label: "Consignee address" },
          { key: "deliveryAgent", label: "Delivery agent" },
          { key: "remarks", label: "Remarks" },
          { key: "blmOnboardDate", label: "Blm onboard date" },
          { key: "placeOfDelivery", label: "Place of delivery / Destination" },
          { key: "carrierName", label: "Carrier name" },
          { key: "clientName", label: "Client name" },
          { key: "actualSeal", label: "Actual seal" },
          { key: "grossWeight", label: "Gross weight" },
          { key: "truckNo", label: "Truck No." },
          { key: "truckType", label: "Truck type" },
          { key: "vesselName", label: "Vessel Name" },
          { key: "commodity", label: "Commodity" },
          { key: "containerNo", label: "Container No." },
          { key: "driverName", label: "Driver Name" },
          { key: "sail", label: "Sail" },
          { key: "exitDate", label: "Exit Date" },
          { key: "shippedOnBoard", label: "Shipped On Board" },
        ]}
        rows={containers.map((c): SearchableRow => {
          const b = c.booking;
          return {
            key: c.id,
            search: [b.jobNo, c.containerNo, b.clientOrg.name].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.jobNo ?? "—"}
                </Link>
              ),
              subjobNo: <span className="text-text-dim">—</span>,
              vesselNo: <span className="text-text-dim">{b.vessel?.imoNumber ?? "—"}</span>,
              polCode: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
              podCode: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
              cmr: <span className="text-text-dim">—</span>,
              rpt: <span className="text-text-dim">—</span>,
              truckWayNo: <span className="text-text-dim">—</span>,
              reachFinalDest: <span className="text-text-dim">—</span>,
              jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              podEta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
              consigneeAddress: <span className="text-text-dim">—</span>,
              deliveryAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
              remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
              blmOnboardDate: <span className="text-text-dim">—</span>,
              placeOfDelivery: <span className="text-text-dim">{b.placeOfDelivery?.name ?? "—"}</span>,
              carrierName: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
              clientName: b.clientOrg.name,
              actualSeal: <span className="text-text-dim">{c.sealNo ?? "—"}</span>,
              grossWeight: <span className="text-text-dim">{c.grossWeight?.toString() ?? "—"}</span>,
              truckNo: <span className="text-text-dim">—</span>,
              truckType: <span className="text-text-dim">—</span>,
              vesselName: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
              commodity: <span className="text-text-dim">{c.commodity?.description ?? "—"}</span>,
              containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
              driverName: <span className="text-text-dim">—</span>,
              sail: <span className="text-text-dim">—</span>,
              exitDate: <span className="text-text-dim">—</span>,
              shippedOnBoard: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
            },
          };
        })}
        emptyMessage="No container activity matches this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
