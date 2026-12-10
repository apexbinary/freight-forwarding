import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { ShipmentDsrModal } from "@/components/customer-service/ShipmentDsrModal";
import { upsertShipmentDsr } from "../../actions";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R14 "Shipment DSR Report"
// (`DSR_REPORT_FORMAT2`) — 35 confirmed result columns, an import
// customs-clearance tracking sheet distinct from every other Booking field
// in this clone — isolated into its own ShipmentDsr model rather than
// bloating Booking with fields nothing else references. "Days Taken" is
// computed here (Discharge Date -> Loading Date), not stored.
export default async function ShipmentDsrFormat2Page({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const hblNo = param(sp, "hblNo");
  const shipmentNo = param(sp, "shipmentNo");

  const canEdit = hasPermission(session, "CUSTOMER_SERVICE", "edit");

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: { pod: true, parties: { include: { org: true } }, containers: true, shipmentDsr: true },
    orderBy: { shipmentDate: "desc" },
    take: 300,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "text", name: "hblNo", label: "BL No." },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
  ];

  const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";
  const daysBetween = (a: Date | null | undefined, b: Date | null | undefined) =>
    a && b ? Math.round((b.getTime() - a.getTime()) / 86400000) : null;

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Shipment DSR Report</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, hblNo, shipmentNo }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "shipmentNo", label: "Shipment No." },
            { key: "consigneeName", label: "Consignee name" },
            { key: "customerRefNo", label: "Customer Ref. no" },
            { key: "currentStatus", label: "Current status" },
            { key: "destination", label: "Destination" },
            { key: "borderPoint", label: "Border Point" },
            { key: "invoiceNumber", label: "Invoice Number" },
            { key: "blNo", label: "BL NO." },
            { key: "totalPcs", label: "Total no. of PCS" },
            { key: "cargoDesc", label: "Cargo Desc" },
            { key: "containerNo", label: "Container no." },
            { key: "weight", label: "Weight" },
            { key: "size", label: "size" },
            { key: "lineName", label: "Line name" },
            { key: "cargoAllocationReceived", label: "Cargo Allocation received" },
            { key: "eta", label: "ETA" },
            { key: "dischargeDate", label: "Discharge Date" },
            { key: "freeDaysEnd", label: "Free Days End" },
            { key: "releaseOrderDate", label: "Release order date" },
            { key: "doReceivedDate", label: "DO received date" },
            { key: "portChargesPaid", label: "P/Charges paid" },
            { key: "truckCardsReceivedDate", label: "Truck Cards Received date" },
            { key: "t1RefDate", label: "T1 Ref Date" },
            { key: "loadingDate", label: "Loading date" },
            { key: "finalDestinationArrival", label: "Final Destination Arrival" },
            { key: "cargoOffloaded", label: "Cargo Offloaded" },
            { key: "truckTrailerNo", label: "Truck/trailer no" },
            { key: "assessmentSentToClient", label: "Assessment sent to client" },
            { key: "dutiesPaid", label: "Duties Paid" },
            { key: "dutiesReflectedInSystem", label: "Duties Reflected In System" },
            { key: "tbsInvoiceReceived", label: "TBS Invoice Received" },
            { key: "tbsPaymentReflected", label: "TBS Payment Reflected" },
            { key: "daysTaken", label: "Days Taken" },
            { key: "comments", label: "Comments" },
            { key: "assessmentReceived", label: "Assessment Received" },
            { key: "action", label: "" },
          ]}
          rows={shipments.map((b): SearchableRow => {
            const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
            const containerNo = b.containers[0]?.containerNo;
            const r = b.shipmentDsr;
            const daysTaken = daysBetween(r?.dischargeDate, r?.loadingDate);
            return {
              key: b.id,
              search: [b.shipmentNo, consignee, r?.customerRefNo].filter(Boolean).join(" "),
              cells: {
                shipmentNo: <span className="text-text-dim">{b.shipmentNo}</span>,
                consigneeName: <span className="text-text-dim">{consignee ?? "—"}</span>,
                customerRefNo: <span className="text-text-dim">{r?.customerRefNo ?? "—"}</span>,
                currentStatus: <span className="text-text-dim">{r?.currentStatus ?? b.shipmentStatus ?? "—"}</span>,
                destination: <span className="text-text-dim">{r?.destinationText ?? b.pod?.code ?? "—"}</span>,
                borderPoint: <span className="text-text-dim">{r?.borderPoint ?? "—"}</span>,
                invoiceNumber: <span className="text-text-dim">{r?.invoiceNumber ?? "—"}</span>,
                blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
                totalPcs: <span className="text-text-dim">{r?.totalPcs ?? "—"}</span>,
                cargoDesc: <span className="text-text-dim">{r?.cargoDesc ?? "—"}</span>,
                containerNo: <span className="text-text-dim">{containerNo ?? "—"}</span>,
                weight: <span className="text-text-dim">{r?.weight ? Number(r.weight).toFixed(2) : "—"}</span>,
                size: <span className="text-text-dim">{r?.size ?? "—"}</span>,
                lineName: <span className="text-text-dim">{r?.lineName ?? "—"}</span>,
                cargoAllocationReceived: <span className="text-text-dim">{d(r?.cargoAllocationReceivedDate)}</span>,
                eta: <span className="text-text-dim">{d(b.eta)}</span>,
                dischargeDate: <span className="text-text-dim">{d(r?.dischargeDate)}</span>,
                freeDaysEnd: <span className="text-text-dim">{d(r?.freeDaysEndDate)}</span>,
                releaseOrderDate: <span className="text-text-dim">{d(r?.releaseOrderDate)}</span>,
                doReceivedDate: <span className="text-text-dim">{d(r?.doReceivedDate)}</span>,
                portChargesPaid: <span className="text-text-dim">{d(r?.portChargesPaidDate)}</span>,
                truckCardsReceivedDate: <span className="text-text-dim">{d(r?.truckCardsReceivedDate)}</span>,
                t1RefDate: <span className="text-text-dim">{d(r?.t1RefDate)}</span>,
                loadingDate: <span className="text-text-dim">{d(r?.loadingDate)}</span>,
                finalDestinationArrival: <span className="text-text-dim">{d(r?.finalDestinationArrivalDate)}</span>,
                cargoOffloaded: <span className="text-text-dim">{d(r?.cargoOffloadedDate)}</span>,
                truckTrailerNo: <span className="text-text-dim">{r?.truckTrailerNo ?? "—"}</span>,
                assessmentSentToClient: <span className="text-text-dim">{d(r?.assessmentSentToClientDate)}</span>,
                dutiesPaid: <span className="text-text-dim">{d(r?.dutiesPaidDate)}</span>,
                dutiesReflectedInSystem: <span className="text-text-dim">{d(r?.dutiesReflectedInSystemDate)}</span>,
                tbsInvoiceReceived: <span className="text-text-dim">{d(r?.tbsInvoiceReceivedDate)}</span>,
                tbsPaymentReflected: <span className="text-text-dim">{d(r?.tbsPaymentReflectedDate)}</span>,
                daysTaken: <span className="text-text-dim">{daysTaken ?? "—"}</span>,
                comments: <span className="text-text-dim">{r?.comments ?? "—"}</span>,
                assessmentReceived: <span className="text-text-dim">{d(r?.assessmentReceivedDate)}</span>,
                action: canEdit ? (
                  <ShipmentDsrModal
                    action={upsertShipmentDsr.bind(null, b.id)}
                    shipmentLabel={b.shipmentNo ?? ""}
                    initialValues={{
                      customerRefNo: r?.customerRefNo,
                      currentStatus: r?.currentStatus,
                      destinationText: r?.destinationText,
                      borderPoint: r?.borderPoint,
                      invoiceNumber: r?.invoiceNumber,
                      totalPcs: r?.totalPcs?.toString(),
                      cargoDesc: r?.cargoDesc,
                      weight: r?.weight?.toString(),
                      size: r?.size,
                      lineName: r?.lineName,
                      truckTrailerNo: r?.truckTrailerNo,
                      comments: r?.comments,
                      cargoAllocationReceivedDate: r?.cargoAllocationReceivedDate?.toISOString().slice(0, 10),
                      dischargeDate: r?.dischargeDate?.toISOString().slice(0, 10),
                      freeDaysEndDate: r?.freeDaysEndDate?.toISOString().slice(0, 10),
                      releaseOrderDate: r?.releaseOrderDate?.toISOString().slice(0, 10),
                      doReceivedDate: r?.doReceivedDate?.toISOString().slice(0, 10),
                      portChargesPaidDate: r?.portChargesPaidDate?.toISOString().slice(0, 10),
                      truckCardsReceivedDate: r?.truckCardsReceivedDate?.toISOString().slice(0, 10),
                      t1RefDate: r?.t1RefDate?.toISOString().slice(0, 10),
                      loadingDate: r?.loadingDate?.toISOString().slice(0, 10),
                      finalDestinationArrivalDate: r?.finalDestinationArrivalDate?.toISOString().slice(0, 10),
                      cargoOffloadedDate: r?.cargoOffloadedDate?.toISOString().slice(0, 10),
                      assessmentSentToClientDate: r?.assessmentSentToClientDate?.toISOString().slice(0, 10),
                      dutiesPaidDate: r?.dutiesPaidDate?.toISOString().slice(0, 10),
                      dutiesReflectedInSystemDate: r?.dutiesReflectedInSystemDate?.toISOString().slice(0, 10),
                      tbsInvoiceReceivedDate: r?.tbsInvoiceReceivedDate?.toISOString().slice(0, 10),
                      tbsPaymentReflectedDate: r?.tbsPaymentReflectedDate?.toISOString().slice(0, 10),
                      assessmentReceivedDate: r?.assessmentReceivedDate?.toISOString().slice(0, 10),
                    }}
                  />
                ) : null,
              },
            };
          })}
          emptyMessage="No shipments match this filter."
          searchPlaceholder="Refine within these results…"
        />
      </div>
    </div>
  );
}
