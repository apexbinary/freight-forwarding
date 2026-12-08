import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { generateEdi } from "../../bookings/actions";
import type { Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "CREATED_DATE", label: "Created Date" },
  { value: "JOB_DATE", label: "Job Date" },
];

// 04-reference-field-inventory.md D4 "CCN FWB/FHL EDI Job List" — Singapore
// Customs air EDI. Simplified from the confirmed FWB/FHL-submission pair of
// columns to one "EDI Status" column: this clone's EdiExport model records
// one generation event per booking+format, not separate FWB vs FHL message
// sub-types within that format.
export default async function CcnEdiPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const branchId = param(sp, "branchId");
  const flightName = param(sp, "flightName");
  const jobNo = param(sp, "jobNo");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const mblNo = param(sp, "mblNo");

  const dateColumn = dateField === "ATD_ETD" ? "etd" : dateField === "CREATED_DATE" ? "createdAt" : "jobDate";

  const [branches, locations, ediFormat] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.ediFormat.findFirst({ where: { companyId: session.companyId, code: "CCN_FWB_FHL" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    department: { in: ["AIR_EXPORT", "AIR_IMPORT"] },
    [dateColumn]: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(flightName ? { flightName: { contains: flightName, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { branch: true, pol: true, pod: true, pof: true, ediExports: { where: { ediFormatId: ediFormat?.id } } },
    orderBy: { jobDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "text", name: "flightName", label: "Flight Name" },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "mblNo", label: "MAWB No" },
  ];

  const boundGenerateEdi = ediFormat ? generateEdi : null;

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">CCN FWB/FHL EDI Job List</h1>
      <p className="mb-4 text-sm text-text-dim">Singapore Customs FWB/FHL EDI for Listed Master/House jobs.</p>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, branchId, flightName, jobNo, polId, podId, mblNo }}
      />

      <SearchableTable
        columns={[
          { key: "branch", label: "Branch" },
          { key: "department", label: "Department" },
          { key: "flightName", label: "Flight Name" },
          { key: "flightNo", label: "Flight No" },
          { key: "mblNo", label: "MAWB No" },
          { key: "pol", label: "POL" },
          { key: "etd", label: "ETD" },
          { key: "pod", label: "POD" },
          { key: "eta", label: "ETA" },
          { key: "pof", label: "POF" },
          { key: "jobNo", label: "Job No" },
          { key: "jobDate", label: "Job Date" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "status", label: "EDI Status" },
          { key: "action", label: "" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.flightName, b.mblNo].filter(Boolean).join(" "),
          cells: {
            branch: <span className="text-text-dim">{b.branch.name}</span>,
            department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
            flightName: <span className="text-text-dim">{b.flightName ?? "—"}</span>,
            flightNo: <span className="text-text-dim">{b.flightNo ?? "—"}</span>,
            mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
            pol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
            etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
            pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
            eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
            pof: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
            jobNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                {b.jobNo ?? "—"}
              </Link>
            ),
            jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
            shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
            status: <span className="text-text-dim">{b.ediExports.length > 0 ? "Generated" : "Not Generated"}</span>,
            action:
              boundGenerateEdi && ediFormat ? (
                <form action={boundGenerateEdi.bind(null, b.id)}>
                  <input type="hidden" name="ediFormatId" value={ediFormat.id} />
                  <button type="submit" className="text-accent hover:underline">
                    Generate
                  </button>
                </form>
              ) : null,
          },
        }))}
        emptyMessage="No air jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
