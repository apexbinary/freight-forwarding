import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

// 04-reference-field-inventory.md R-D11 "KPI - Shipment/Job Status Update"
// (page 927) — the import customs milestone tracker. DO Collected Date
// reuses the existing `doDate` field; Bayan No./Inspection Date/Customs
// Duty Paid Date/Clearance Date/Delivery Date aren't modeled (same customs-
// milestone category as several other reports in this batch) — kept as
// columns but always "—". The reference app's per-row Update button isn't
// built here (this is a read-only report, not a D-tile action screen).
export default async function KpiStatusUpdatePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const shipmentNo = param(sp, "shipmentNo");
  const jobNo = param(sp, "jobNo");
  const hblNo = param(sp, "hblNo");

  const dateColumn = dateField === "ATD_ETD" ? "etd" : dateField === "ATA_ETA" ? "eta" : dateField === "CREATED_DATE" ? "createdAt" : dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    [dateColumn]: { gte: from, lte: to },
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { branch: true, clientOrg: true, carrierOrg: true, salesPerson: true, por: true, pol: true, pod: true },
    orderBy: { jobDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "hblNo", label: "HBL / HAWB No." },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">KPI - Shipment/Job Status Update</h1>
      <p className="mb-4 text-sm text-text-dim">Import customs milestone tracker.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, shipmentNo, jobNo, hblNo }} />

      <SearchableTable
        columns={[
          { key: "shipmentNo", label: "Shipment No." },
          { key: "shipmentDate", label: "Shipment Date" },
          { key: "jobNo", label: "Job No." },
          { key: "jobDate", label: "Job Date" },
          { key: "branch", label: "Branch" },
          { key: "department", label: "Department" },
          { key: "client", label: "Client" },
          { key: "broker", label: "Broker" },
          { key: "carrier", label: "Carrier" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "operationPerson", label: "Operation Person" },
          { key: "hblNo", label: "HBL / HAWB No." },
          { key: "porCode", label: "POR Code" },
          { key: "porName", label: "POR Name" },
          { key: "polCode", label: "POL Code" },
          { key: "polName", label: "POL Name" },
          { key: "podCode", label: "POD Code" },
          { key: "podName", label: "POD Name" },
          { key: "eta", label: "ETA" },
          { key: "incoTerm", label: "INCO Terms" },
          { key: "pcs", label: "No of Pcs" },
          { key: "grossWeight", label: "Gross Weight" },
          { key: "doCollectedDate", label: "DO Collected Date" },
          { key: "bayanNo", label: "Bayan No." },
          { key: "initialBayanDate", label: "Initial Bayan Date" },
          { key: "inspectionDate", label: "Inspection Date" },
          { key: "customsDutyPaidDate", label: "Customs Duty Paid Date" },
          { key: "clearanceDate", label: "Clearance Date" },
          { key: "deliveryDate", label: "Delivery Date" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.shipmentNo, b.hblNo, b.clientOrg.name].filter(Boolean).join(" "),
          cells: {
            shipmentNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.shipmentNo ?? "—"}</Link>
            ),
            shipmentDate: <span className="text-text-dim">{b.shipmentDate ? b.shipmentDate.toLocaleDateString() : "—"}</span>,
            jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
            jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
            branch: <span className="text-text-dim">{b.branch.name}</span>,
            department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
            client: b.clientOrg.name,
            broker: <span className="text-text-dim">—</span>,
            carrier: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
            salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
            operationPerson: <span className="text-text-dim">{b.operation ?? "—"}</span>,
            hblNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
            porCode: <span className="text-text-dim">{b.por?.code ?? "—"}</span>,
            porName: <span className="text-text-dim">{b.por?.name ?? "—"}</span>,
            polCode: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
            polName: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
            podCode: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
            podName: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
            eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
            incoTerm: <span className="text-text-dim">{b.incoTerm ?? "—"}</span>,
            pcs: <span className="text-text-dim">—</span>,
            grossWeight: <span className="text-text-dim">—</span>,
            doCollectedDate: <span className="text-text-dim">{b.doDate ? b.doDate.toLocaleDateString() : "—"}</span>,
            bayanNo: <span className="text-text-dim">—</span>,
            initialBayanDate: <span className="text-text-dim">—</span>,
            inspectionDate: <span className="text-text-dim">—</span>,
            customsDutyPaidDate: <span className="text-text-dim">—</span>,
            clearanceDate: <span className="text-text-dim">—</span>,
            deliveryDate: <span className="text-text-dim">—</span>,
            remarks: <span className="text-text-dim">{b.remarks ?? "—"}</span>,
          },
        }))}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
