import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { ShipmentDsrModal } from "@/components/customer-service/ShipmentDsrModal";
import { upsertShipmentDsr } from "../../actions";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R15 "Shipment DSR Report Format1"
// (`SHIPMENT_DSR_REPORT_FORMAT1`) — 62 confirmed result columns, a
// superset of Shipment DSR Report (R14, 35 cols), same shared ShipmentDsr
// model. "Days CY In - Load" is computed here (Storing Order Receive ->
// Loading Date), not stored.
export default async function ShipmentDsrFormat1Page({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const shipmentNo = param(sp, "shipmentNo");
  const hblNo = param(sp, "hblNo");

  const canEdit = hasPermission(session, "CUSTOMER_SERVICE", "edit");

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    shipmentNo: { not: null },
    ...(from || to ? { shipmentDate: { gte: from ? new Date(from) : undefined, lte: to ? new Date(`${to}T23:59:59.999`) : undefined } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
  };

  const shipments = await prisma.booking.findMany({
    where,
    include: { pod: true, placeOfDelivery: true, vessel: true, voyage: true, parties: { include: { org: true } }, containers: true, shipmentDsr: true },
    orderBy: { shipmentDate: "desc" },
    take: 300,
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "text", name: "hblNo", label: "BL No." },
  ];

  const d = (dt: Date | null | undefined) => dt?.toISOString().slice(0, 10) ?? "—";
  const daysBetween = (a: Date | null | undefined, b: Date | null | undefined) =>
    a && b ? Math.round((b.getTime() - a.getTime()) / 86400000) : null;

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Shipment DSR Report Format1</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from, to, shipmentNo, hblNo }} />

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
            { key: "packageType", label: "Package Type" },
            { key: "cargoDesc", label: "Cargo Desc" },
            { key: "containerNo", label: "Container no." },
            { key: "weight", label: "Weight" },
            { key: "size", label: "Size" },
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
            { key: "loadingDate", label: "Loading Date" },
            { key: "finalDestinationArrival", label: "Final Destination Arrival" },
            { key: "cargoOffloaded", label: "Cargo Offloaded" },
            { key: "truckTrailerNo", label: "Truck/trailer no" },
            { key: "assessmentSentToClient", label: "Assessment sent to client" },
            { key: "dutiesPaid", label: "Duties Paid" },
            { key: "dutiesReflectedInSystem", label: "Duties Reflected In System" },
            { key: "tbsInvoiceReceived", label: "TBS Invoice Received" },
            { key: "tbsPaymentReflected", label: "TBS Payment Reflected" },
            { key: "daysDischLoad", label: "Days Disch - Load" },
            { key: "comments", label: "Comments" },
            { key: "carryInDate", label: "Carry In Date" },
            { key: "assessmentReceived", label: "Assessment Received" },
            { key: "cargoTerminal", label: "Cargo Terminal" },
            { key: "placeOfDelivery", label: "Place Of Delivery" },
            { key: "transporter", label: "Transporter" },
            { key: "deliveryNote", label: "Delivery Note" },
            { key: "wharfageReceived", label: "Wharfage Received" },
            { key: "wharfagePaid", label: "Wharfage Paid" },
            { key: "shipmentType", label: "Shipment Type" },
            { key: "voyageNo", label: "Voyage No" },
            { key: "vesselName", label: "Vessel Name" },
            { key: "department", label: "Department" },
            { key: "daysCyInLoad", label: "Days CY In - Load" },
            { key: "declarationDate", label: "Declaration Date" },
            { key: "stuffingCompleted", label: "Stuffing Completed" },
            { key: "loadingPermissionReceived", label: "Loading Permission Received" },
            { key: "portChargesInvoiceRequest", label: "Port Charges Invoice Request" },
            { key: "portChargesInvoiceReceived", label: "Port Charges Invoice Received" },
            { key: "physicalVerificationLocal", label: "Physical Verification (Local)" },
            { key: "portChargesReceived", label: "Port Charges Received" },
            { key: "bondCancellationDate", label: "Bond Cancellation Date" },
            { key: "storingOrderRequest", label: "Storing Order/Drop-off Request" },
            { key: "storingOrderReceive", label: "Storing Order/Drop-off Receive" },
            { key: "demurrageInvoiceRequest", label: "Demurrage Invoice Request" },
            { key: "demurrageInvoicePaid", label: "Demurrage Invoice Paid" },
            { key: "emptyContainerReturnedOffloaded", label: "Empty Container Returned/Offloaded" },
            { key: "shipperName", label: "Shipper Name" },
            { key: "action", label: "" },
          ]}
          rows={shipments.map((b): SearchableRow => {
            const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
            const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
            const transporter = b.parties.find((p) => p.type === "TRANSPORTER")?.org.name;
            const containerNo = b.containers[0]?.containerNo;
            const r = b.shipmentDsr;
            const daysDischLoad = daysBetween(r?.dischargeDate, r?.loadingDate);
            const daysCyInLoad = daysBetween(r?.storingOrderReceiveDate, r?.loadingDate);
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
                packageType: <span className="text-text-dim">{r?.packageType ?? "—"}</span>,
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
                daysDischLoad: <span className="text-text-dim">{daysDischLoad ?? "—"}</span>,
                comments: <span className="text-text-dim">{r?.comments ?? "—"}</span>,
                carryInDate: <span className="text-text-dim">{d(r?.storingOrderReceiveDate)}</span>,
                assessmentReceived: <span className="text-text-dim">{d(r?.assessmentReceivedDate)}</span>,
                cargoTerminal: <span className="text-text-dim">{r?.cargoTerminal ?? "—"}</span>,
                placeOfDelivery: <span className="text-text-dim">{b.placeOfDelivery?.name ?? "—"}</span>,
                transporter: <span className="text-text-dim">{transporter ?? "—"}</span>,
                deliveryNote: <span className="text-text-dim">{r?.deliveryNote ?? "—"}</span>,
                wharfageReceived: <span className="text-text-dim">{d(r?.wharfageReceivedDate)}</span>,
                wharfagePaid: <span className="text-text-dim">{d(r?.wharfagePaidDate)}</span>,
                shipmentType: <span className="text-text-dim">{r?.shipmentType ?? "—"}</span>,
                voyageNo: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
                vesselName: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                daysCyInLoad: <span className="text-text-dim">{daysCyInLoad ?? "—"}</span>,
                declarationDate: <span className="text-text-dim">{d(r?.declarationDate)}</span>,
                stuffingCompleted: <span className="text-text-dim">{d(r?.stuffingCompletedDate)}</span>,
                loadingPermissionReceived: <span className="text-text-dim">{d(r?.loadingPermissionReceivedDate)}</span>,
                portChargesInvoiceRequest: <span className="text-text-dim">{d(r?.portChargesInvoiceRequestDate)}</span>,
                portChargesInvoiceReceived: <span className="text-text-dim">{d(r?.portChargesInvoiceReceivedDate)}</span>,
                physicalVerificationLocal: <span className="text-text-dim">{d(r?.physicalVerificationLocalDate)}</span>,
                portChargesReceived: <span className="text-text-dim">{d(r?.portChargesReceivedDate)}</span>,
                bondCancellationDate: <span className="text-text-dim">{d(r?.bondCancellationDate)}</span>,
                storingOrderRequest: <span className="text-text-dim">{d(r?.storingOrderRequestDate)}</span>,
                storingOrderReceive: <span className="text-text-dim">{d(r?.storingOrderReceiveDate)}</span>,
                demurrageInvoiceRequest: <span className="text-text-dim">{d(r?.demurrageInvoiceRequestDate)}</span>,
                demurrageInvoicePaid: <span className="text-text-dim">{d(r?.demurrageInvoicePaidDate)}</span>,
                emptyContainerReturnedOffloaded: <span className="text-text-dim">{d(r?.emptyContainerReturnedOffloadedDate)}</span>,
                shipperName: <span className="text-text-dim">{shipper ?? "—"}</span>,
                action: canEdit ? (
                  <ShipmentDsrModal
                    action={upsertShipmentDsr.bind(null, b.id)}
                    shipmentLabel={b.shipmentNo ?? ""}
                    extended
                    initialValues={{
                      customerRefNo: r?.customerRefNo,
                      currentStatus: r?.currentStatus,
                      destinationText: r?.destinationText,
                      borderPoint: r?.borderPoint,
                      invoiceNumber: r?.invoiceNumber,
                      totalPcs: r?.totalPcs?.toString(),
                      packageType: r?.packageType,
                      cargoDesc: r?.cargoDesc,
                      weight: r?.weight?.toString(),
                      size: r?.size,
                      lineName: r?.lineName,
                      truckTrailerNo: r?.truckTrailerNo,
                      cargoTerminal: r?.cargoTerminal,
                      deliveryNote: r?.deliveryNote,
                      shipmentType: r?.shipmentType,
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
                      wharfageReceivedDate: r?.wharfageReceivedDate?.toISOString().slice(0, 10),
                      wharfagePaidDate: r?.wharfagePaidDate?.toISOString().slice(0, 10),
                      declarationDate: r?.declarationDate?.toISOString().slice(0, 10),
                      stuffingCompletedDate: r?.stuffingCompletedDate?.toISOString().slice(0, 10),
                      loadingPermissionReceivedDate: r?.loadingPermissionReceivedDate?.toISOString().slice(0, 10),
                      portChargesInvoiceRequestDate: r?.portChargesInvoiceRequestDate?.toISOString().slice(0, 10),
                      portChargesInvoiceReceivedDate: r?.portChargesInvoiceReceivedDate?.toISOString().slice(0, 10),
                      physicalVerificationLocalDate: r?.physicalVerificationLocalDate?.toISOString().slice(0, 10),
                      portChargesReceivedDate: r?.portChargesReceivedDate?.toISOString().slice(0, 10),
                      bondCancellationDate: r?.bondCancellationDate?.toISOString().slice(0, 10),
                      storingOrderRequestDate: r?.storingOrderRequestDate?.toISOString().slice(0, 10),
                      storingOrderReceiveDate: r?.storingOrderReceiveDate?.toISOString().slice(0, 10),
                      demurrageInvoiceRequestDate: r?.demurrageInvoiceRequestDate?.toISOString().slice(0, 10),
                      demurrageInvoicePaidDate: r?.demurrageInvoicePaidDate?.toISOString().slice(0, 10),
                      emptyContainerReturnedOffloadedDate: r?.emptyContainerReturnedOffloadedDate?.toISOString().slice(0, 10),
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
