import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { BookingCustomsModal } from "@/components/customer-service/BookingCustomsModal";
import { upsertBookingCustoms } from "../../actions";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R11 "Job and Shipment with KPI Details,
// Format 1" (`JOB_SHIPMENT_KPI_DETAILS`) — 37 confirmed result columns, all
// customs-clearance checkpoints distinct from R9's shipping KPIs. The
// reference page's second date filter is a confirmed label defect ("From
// Date" shown twice) — treated here as From/To like every other screen.
const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "ATD_ETD", label: "ATD/ETD" },
  { value: "ATA_ETA", label: "ATA/ETA" },
  { value: "CREATED_DATE", label: "Created Date" },
  { value: "BL_DATE", label: "B/L Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

export default async function JobShipmentKpiDetailsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const from = param(sp, "from");
  const to = param(sp, "to");
  const branchId = param(sp, "branchId");
  const department = param(sp, "department");
  const mblNo = param(sp, "mblNo");
  const jobNo = param(sp, "jobNo");

  const dateColumn =
    dateField === "ATD_ETD" ? "etd" : dateField === "ATA_ETA" ? "eta" : dateField === "CREATED_DATE" ? "createdAt" : dateField === "BL_DATE" ? "hblDate" : dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";

  const branches = await prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });
  const canEdit = hasPermission(session, "CUSTOMER_SERVICE", "edit");

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    ...(from || to ? { [dateColumn]: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(branchId ? { branchId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: {
      pol: true,
      pod: true,
      pof: true,
      placeOfDelivery: true,
      vessel: true,
      carrierOrg: true,
      parties: { include: { org: true } },
      containers: { include: { containerType: true, commodity: true } },
      customs: true,
    },
    orderBy: { [dateColumn]: "desc" },
    take: 300,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map(
        (d) => ({ value: d, label: d.replaceAll("_", " ") })
      ),
    },
    { type: "text", name: "mblNo", label: "MBL / MAWB No." },
    { type: "text", name: "jobNo", label: "Job No." },
  ];

  const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Job and Shipment with KPI Details, Format 1</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ dateField, from, to, branchId, department, mblNo, jobNo }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "jobNo", label: "Job No" },
            { key: "shipmentNo", label: "Shipment No" },
            { key: "subjobNo", label: "Subjob No" },
            { key: "department", label: "Department" },
            { key: "firstReceivingDate", label: "First Receiving Date" },
            { key: "hblNo", label: "HBL No" },
            { key: "mblNo", label: "MBL No" },
            { key: "consignee", label: "Consignee" },
            { key: "container", label: "Container" },
            { key: "description", label: "Description" },
            { key: "containerType", label: "Container Type" },
            { key: "carrierName", label: "Carrier Name" },
            { key: "gWeight", label: "G.Weight" },
            { key: "podCode", label: "POD Code" },
            { key: "pofCode", label: "POF Code" },
            { key: "manifestSent", label: "Manifest Sent" },
            { key: "vesselName", label: "Vessel / Flight Name" },
            { key: "polCode", label: "POL Code" },
            { key: "jobStatus", label: "Job Status" },
            { key: "placeOfDelivery", label: "Place of Delivery" },
            { key: "podEta", label: "POD ETA" },
            { key: "atbOn", label: "ATB On" },
            { key: "icdCarryInDate", label: "ICD Carry In Date" },
            { key: "wharfagePaidDate", label: "Wharfage Paid Date" },
            { key: "customsReleaseDate", label: "Customs Release Date" },
            { key: "portChargesGeneratedOn", label: "Port Charges Generated On" },
            { key: "borderCrossingDate", label: "Border Crossing Date" },
            { key: "bondValidationDate", label: "Bond Validation Date" },
            { key: "doDate", label: "DO Date" },
            { key: "chemicalPermitDg", label: "Chemical Permit & DG Y/N" },
            { key: "portClerk", label: "Port Clerk" },
            { key: "emptyContainerReturnDate", label: "Empty Container Return Date" },
            { key: "truckTrailer", label: "Truck/Trailer" },
            { key: "transporter", label: "Transporter" },
            { key: "tansadAssessedBy", label: "Tansad Assesed By" },
            { key: "assessmentNo", label: "Assessment No" },
            { key: "assessmentDate", label: "Assessment Date" },
            { key: "action", label: "" },
          ]}
          rows={jobs.map((b): SearchableRow => {
            const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
            const transporter = b.parties.find((p) => p.type === "TRANSPORTER")?.org.name;
            const firstContainer = b.containers[0];
            const c = b.customs;
            return {
              key: b.id,
              search: [b.jobNo, b.shipmentNo, b.hblNo, b.mblNo].filter(Boolean).join(" "),
              cells: {
                jobNo: <span className="text-text-dim">{b.jobNo}</span>,
                shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
                subjobNo: <span className="text-text-dim">—</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                firstReceivingDate: <span className="text-text-dim">{d(b.firstReceivingDate)}</span>,
                hblNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
                consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
                container: <span className="text-text-dim">{firstContainer?.containerNo ?? "—"}</span>,
                description: <span className="text-text-dim">{firstContainer?.commodity?.description ?? b.commodityDescription ?? "—"}</span>,
                containerType: <span className="text-text-dim">{firstContainer?.containerType?.isoCode ?? "—"}</span>,
                carrierName: <span className="text-text-dim">{b.carrierOrg?.name ?? "—"}</span>,
                gWeight: <span className="text-text-dim">{firstContainer?.grossWeight ? Number(firstContainer.grossWeight).toFixed(2) : "—"}</span>,
                podCode: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
                pofCode: <span className="text-text-dim">{b.pof?.code ?? "—"}</span>,
                manifestSent: <span className="text-text-dim">{c?.manifestSent ? "Yes" : "No"}</span>,
                vesselName: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
                polCode: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
                jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
                placeOfDelivery: <span className="text-text-dim">{b.placeOfDelivery?.name ?? "—"}</span>,
                podEta: <span className="text-text-dim">{d(b.eta)}</span>,
                atbOn: <span className="text-text-dim">{d(c?.atbOn)}</span>,
                icdCarryInDate: <span className="text-text-dim">{d(c?.icdCarryInDate)}</span>,
                wharfagePaidDate: <span className="text-text-dim">{d(c?.wharfagePaidDate)}</span>,
                customsReleaseDate: <span className="text-text-dim">{d(c?.customsReleaseDate)}</span>,
                portChargesGeneratedOn: <span className="text-text-dim">{d(c?.portChargesGeneratedOn)}</span>,
                borderCrossingDate: <span className="text-text-dim">{d(c?.borderCrossingDate)}</span>,
                bondValidationDate: <span className="text-text-dim">{d(c?.bondValidationDate)}</span>,
                doDate: <span className="text-text-dim">{d(b.doDate)}</span>,
                chemicalPermitDg: <span className="text-text-dim">{c?.chemicalPermitDg ? "Yes" : "No"}</span>,
                portClerk: <span className="text-text-dim">{c?.portClerk ?? "—"}</span>,
                emptyContainerReturnDate: <span className="text-text-dim">{d(c?.emptyContainerReturnDate)}</span>,
                truckTrailer: <span className="text-text-dim">{c?.truckTrailerNo ?? "—"}</span>,
                transporter: <span className="text-text-dim">{transporter ?? "—"}</span>,
                tansadAssessedBy: <span className="text-text-dim">{c?.tansadAssessedBy ?? "—"}</span>,
                assessmentNo: <span className="text-text-dim">{c?.assessmentNo ?? "—"}</span>,
                assessmentDate: <span className="text-text-dim">{d(c?.assessmentDate)}</span>,
                action: canEdit ? (
                  <BookingCustomsModal
                    action={upsertBookingCustoms.bind(null, b.id)}
                    jobLabel={b.jobNo ?? ""}
                    initialValues={{
                      manifestSent: c?.manifestSent ?? false,
                      atbOn: c?.atbOn ? c.atbOn.toISOString().slice(0, 10) : "",
                      icdCarryInDate: c?.icdCarryInDate ? c.icdCarryInDate.toISOString().slice(0, 10) : "",
                      wharfagePaidDate: c?.wharfagePaidDate ? c.wharfagePaidDate.toISOString().slice(0, 10) : "",
                      customsReleaseDate: c?.customsReleaseDate ? c.customsReleaseDate.toISOString().slice(0, 10) : "",
                      portChargesGeneratedOn: c?.portChargesGeneratedOn ? c.portChargesGeneratedOn.toISOString().slice(0, 10) : "",
                      borderCrossingDate: c?.borderCrossingDate ? c.borderCrossingDate.toISOString().slice(0, 10) : "",
                      bondValidationDate: c?.bondValidationDate ? c.bondValidationDate.toISOString().slice(0, 10) : "",
                      chemicalPermitDg: c?.chemicalPermitDg ?? false,
                      portClerk: c?.portClerk ?? "",
                      emptyContainerReturnDate: c?.emptyContainerReturnDate ? c.emptyContainerReturnDate.toISOString().slice(0, 10) : "",
                      truckTrailerNo: c?.truckTrailerNo ?? "",
                      tansadAssessedBy: c?.tansadAssessedBy ?? "",
                      assessmentNo: c?.assessmentNo ?? "",
                      assessmentDate: c?.assessmentDate ? c.assessmentDate.toISOString().slice(0, 10) : "",
                    }}
                  />
                ) : null,
              },
            };
          })}
          emptyMessage="No jobs match this filter."
          searchPlaceholder="Refine within these results…"
        />
      </div>
    </div>
  );
}
