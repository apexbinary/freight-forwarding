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
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

// 04-reference-field-inventory.md R-D9 "Job DSR Report" (page 951) — the
// single most divergent confirmed report: a supplier/commodity-trading
// cargo tracker (Item No, Grade, Batch, fumigation dates, duration-after-X
// calculations). None of that is anywhere in this clone's freight-
// forwarding domain model, and adding ~20 commodity-trading-specific fields
// just for one report would be far more invasive than the rest of this
// backlog. Heavily simplified to the handful of columns this clone can
// genuinely back (Job No, Supplier, Shipping Line, Vessel/Voyage, dates,
// MBL, Incoterm, Carrier Booking Ref) — everything else is kept as a column
// (matching the confirmed 40-column spec) but always "—".
export default async function JobDsrPage({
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

  const dateColumn = dateField === "ATD_ETD" ? "etd" : dateField === "ATA_ETA" ? "eta" : dateField === "CREATED_DATE" ? "createdAt" : dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    [dateColumn]: { gte: from, lte: to },
    ...(department ? { department: department as Department } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { vessel: true, voyage: true, carrierOrg: true, parties: { include: { org: true } } },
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
  ];

  const extraColumns = [
    "Item No", "Grade Name", "Batch", "Quantity In Kg", "Cont. Qty.", "Type", "Departure Port", "Destination Port",
    "Transfer PO #", "SI Received", "Agent Allocated", "Cont Loading Date", "Fumigation Started",
    "Fumigation Completion Date", "Port Delivery Date", "Loading On Vessel Completed Date",
    "Container Duration After Receiving Si And Loading #days", "Container Duration after loading from the Factory #days",
    "Container Duration after Fumigation #days", "Container Duration after port delivery #days",
    "Expected Ocean Transit Time", "Early/Delayed Arrival day", "Risk Category", "Comments", "SCAC Code",
    "Freight Booking Number",
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Job DSR Report</h1>
      <p className="mb-4 text-sm text-text-dim">
        Supplier-level cargo tracker. This clone&apos;s schema doesn&apos;t model commodity-trading detail (item/grade/
        batch/fumigation) — those columns are kept to match the confirmed spec but always show &quot;—&quot;.
      </p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, department, jobNo }} />

      {bookings.length === 0 ? (
        <p className="px-3 py-6 text-center text-text-faint">No jobs match this filter.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-1 text-text-dim">
              <tr>
                {["Job No", "Suppliers Ref No.", "Supplier", "Incoterm", "Shipping Line", "Vessel", "Voyage", "Vessel Departure Date", "Expected Date of Arrival", "Vessel Arrival At POD", "Carrier Booking Ref", "Remarks", "Master Bill of Lading", ...extraColumns].map((c) => (
                  <th key={c} className="whitespace-nowrap px-3 py-2 font-medium">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const supplier = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
                return (
                  <tr key={b.id} className="border-t border-border-soft hover:bg-bg-1">
                    <td className="px-3 py-2">
                      <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? "—"}</Link>
                    </td>
                    <td className="px-3 py-2 text-text-dim">—</td>
                    <td className="px-3 py-2 text-text-dim">{supplier ?? "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.incoTerm ?? "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.carrierOrg?.name ?? "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.vessel?.name ?? "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.voyage?.voyageNo ?? "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.ata ? b.ata.toLocaleDateString() : "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.carrierBookingNo ?? "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.remarks ?? "—"}</td>
                    <td className="px-3 py-2 text-text-dim">{b.mblNo ?? "—"}</td>
                    {extraColumns.map((c) => (
                      <td key={c} className="px-3 py-2 text-text-dim">—</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
