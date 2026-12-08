import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

// 04-reference-field-inventory.md R-D13 "Nomination / Salesperson Report
// Details" (page 915). Nomination Agent/Flag filters are dropped — no
// "nomination" concept exists anywhere in this clone's schema, and a
// dropdown with no backing field would be worse than omitting it. Booking
// Volume/Weight reuse the existing planned `volume`/`grossWeight` fields
// added for the Enquiry wizard (the booking-stage estimate); Volume/
// G.Weight are the actual container-level totals — a genuine planned-vs-
// actual pair this clone already models.
export default async function NominationSalespersonDetailsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");
  const salesPersonId = param(sp, "salesPersonId");

  const dateColumn = dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    [dateColumn]: { gte: from, lte: to },
    ...(department ? { department: department as Department } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      pol: { include: { country: true } }, pod: true, clientOrg: true, salesPerson: true,
      carrierAgentOrg: true, containers: true, parties: { include: { org: true } },
    },
    orderBy: { jobDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Nomination / Salesperson Report Details</h1>
      <p className="mb-4 text-sm text-text-dim">Per-shipment nomination and salesperson detail.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, department, jobNo, shipmentNo, salesPersonId }} />

      <SearchableTable
        columns={[
          { key: "originAgent", label: "Origin Agent" },
          { key: "polCountry", label: "POL Country" },
          { key: "polName", label: "POL Name" },
          { key: "department", label: "Department" },
          { key: "jobNo", label: "Job No." },
          { key: "jobDate", label: "Job Date" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "shipmentDate", label: "Shipment Date" },
          { key: "poNo", label: "PO NO#" },
          { key: "salesPerson", label: "Salesperson" },
          { key: "client", label: "Client" },
          { key: "shipper", label: "Shipper" },
          { key: "consignee", label: "Consignee" },
          { key: "podName", label: "POD Name" },
          { key: "bookingVolume", label: "Booking Volume" },
          { key: "bookingWeight", label: "Booking Weight" },
          { key: "volume", label: "Volume" },
          { key: "gweight", label: "G.Weight" },
          { key: "chargeableUnit", label: "Chargeable Unit" },
          { key: "mode", label: "Mode" },
          { key: "fclLcl", label: "FCL / LCL" },
          { key: "exim", label: "EXIM" },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
          const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
          const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
          const gweight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
          const mode = b.department.startsWith("AIR") ? "AIR" : "SEA";
          const fclLcl = b.department.includes("FCL") ? "FCL" : b.department.includes("LCL") ? "LCL" : "—";
          const exim = b.department.includes("EXPORT") ? "EXPORT" : b.department.includes("IMPORT") ? "IMPORT" : "—";
          return {
            key: b.id,
            search: [b.jobNo, b.shipmentNo, b.clientOrg.name].filter(Boolean).join(" "),
            cells: {
              originAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
              polCountry: <span className="text-text-dim">{b.pol?.country?.name ?? "—"}</span>,
              polName: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? "—"}</Link>
              ),
              jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              shipmentDate: <span className="text-text-dim">{b.shipmentDate ? b.shipmentDate.toLocaleDateString() : "—"}</span>,
              poNo: <span className="text-text-dim">—</span>,
              salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
              client: b.clientOrg.name,
              shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
              consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
              podName: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
              bookingVolume: <span className="text-text-dim">{b.volume?.toString() ?? "—"}</span>,
              bookingWeight: <span className="text-text-dim">{b.grossWeight?.toString() ?? "—"}</span>,
              volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
              gweight: <span className="text-text-dim">{gweight ? gweight.toFixed(2) : "—"}</span>,
              chargeableUnit: <span className="text-text-dim">{b.chargeableUnit ?? "—"}</span>,
              mode: <span className="text-text-dim">{mode}</span>,
              fclLcl: <span className="text-text-dim">{fclLcl}</span>,
              exim: <span className="text-text-dim">{exim}</span>,
            },
          };
        })}
        emptyMessage="No shipments match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
