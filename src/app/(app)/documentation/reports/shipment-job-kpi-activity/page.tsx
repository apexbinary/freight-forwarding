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

// 04-reference-field-inventory.md R-D17 "Shipment/Job KPI Activity List"
// (page 897) — a document-workflow milestone log (Booking Confirmed On,
// Packing List on, Draft Received/Confirmed on, Invoice Requested/Paid On,
// OBL Released on, etc.). None of those per-step dates are modeled in this
// clone (document lifecycle here is tracked via Attachment/status fields,
// not per-milestone timestamps) — kept as columns but always "—". Freight
// Terms, Carrier Booking No., and Doc Cutoff On reuse existing fields.
export default async function ShipmentJobKpiActivityPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");

  const dateColumn = dateField === "ATD_ETD" ? "etd" : dateField === "ATA_ETA" ? "eta" : dateField === "CREATED_DATE" ? "createdAt" : dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";

  const [branches, clients, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    [dateColumn]: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { pol: true, pod: true, por: true, pof: true, vessel: true, voyage: true },
    orderBy: { jobDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    { type: "text", name: "jobNo", label: "Job No." },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Shipment/Job KPI Activity List</h1>
      <p className="mb-4 text-sm text-text-dim">Per-job process-milestone activity log.</p>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, branchId, clientOrgId, salesPersonId, department, jobNo, shipmentNo }}
      />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No." },
          { key: "jobDate", label: "Job Date" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "jobStatus", label: "Job Status" },
          { key: "mblNo", label: "MBL No." },
          { key: "blNo", label: "BL No." },
          { key: "vessel", label: "Vessel/Flight Name" },
          { key: "voyage", label: "Vessel/Flight No." },
          { key: "por", label: "POR" },
          { key: "pol", label: "POL" },
          { key: "pod", label: "POD" },
          { key: "pof", label: "POF" },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "remarks", label: "Remarks" },
          { key: "createdOn", label: "Created On" },
          { key: "freightTerms", label: "Freight Terms" },
          { key: "carrierBookingNo", label: "Carrier Booking No." },
          { key: "bookingConfirmedOn", label: "Booking Confirmed On" },
          { key: "bookingOnUsd", label: "Booking on (USD)" },
          { key: "packingListOn", label: "Packing List on" },
          { key: "siBlSubmittedOn", label: "SI/BL Submitted on" },
          { key: "draftReceivedOn", label: "Draft Received On" },
          { key: "draftConfirmedOn", label: "Draft Confirmed on" },
          { key: "invoiceRequestedOn", label: "Invoice Requested on" },
          { key: "invoicePaidOn", label: "Invoice Paid On" },
          { key: "oblReleasedOn", label: "OBL Released on" },
          { key: "submissionDateOn", label: "Submission Date on" },
          { key: "docCutoffOn", label: "Doc Cutoff On" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.shipmentNo, b.mblNo, b.hblNo].filter(Boolean).join(" "),
          cells: {
            jobNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? "—"}</Link>
            ),
            jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
            shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
            jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
            mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
            blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
            vessel: <span className="text-text-dim">{b.vessel?.name ?? b.flightName ?? "—"}</span>,
            voyage: <span className="text-text-dim">{b.voyage?.voyageNo ?? b.flightNo ?? "—"}</span>,
            por: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
            pol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
            pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
            pof: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
            etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
            eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
            remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
            createdOn: <span className="text-text-dim">{b.createdAt.toLocaleDateString()}</span>,
            freightTerms: <span className="text-text-dim">{b.freightTerms ?? "—"}</span>,
            carrierBookingNo: <span className="text-text-dim">{b.carrierBookingNo ?? "—"}</span>,
            bookingConfirmedOn: <span className="text-text-dim">—</span>,
            bookingOnUsd: <span className="text-text-dim">—</span>,
            packingListOn: <span className="text-text-dim">—</span>,
            siBlSubmittedOn: <span className="text-text-dim">—</span>,
            draftReceivedOn: <span className="text-text-dim">—</span>,
            draftConfirmedOn: <span className="text-text-dim">—</span>,
            invoiceRequestedOn: <span className="text-text-dim">—</span>,
            invoicePaidOn: <span className="text-text-dim">—</span>,
            oblReleasedOn: <span className="text-text-dim">—</span>,
            submissionDateOn: <span className="text-text-dim">—</span>,
            docCutoffOn: <span className="text-text-dim">{b.documentationCutoffDate ? b.documentationCutoffDate.toLocaleDateString() : "—"}</span>,
          },
        }))}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
