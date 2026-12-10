"use client";

import { useState } from "react";
import { Modal } from "@/components/common/Modal";

type Values = Record<string, string | null | undefined>;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-text-dim">{label}</label>
      {children}
    </div>
  );
}

const DATE_FIELDS: { name: string; label: string }[] = [
  { name: "cargoAllocationReceivedDate", label: "Cargo Allocation Received" },
  { name: "dischargeDate", label: "Discharge Date" },
  { name: "freeDaysEndDate", label: "Free Days End" },
  { name: "releaseOrderDate", label: "Release Order Date" },
  { name: "doReceivedDate", label: "DO Received Date" },
  { name: "portChargesPaidDate", label: "P/Charges Paid" },
  { name: "truckCardsReceivedDate", label: "Truck Cards Received" },
  { name: "t1RefDate", label: "T1 Ref Date" },
  { name: "loadingDate", label: "Loading Date" },
  { name: "finalDestinationArrivalDate", label: "Final Destination Arrival" },
  { name: "cargoOffloadedDate", label: "Cargo Offloaded" },
  { name: "assessmentSentToClientDate", label: "Assessment Sent to Client" },
  { name: "dutiesPaidDate", label: "Duties Paid" },
  { name: "dutiesReflectedInSystemDate", label: "Duties Reflected In System" },
  { name: "tbsInvoiceReceivedDate", label: "TBS Invoice Received" },
  { name: "tbsPaymentReflectedDate", label: "TBS Payment Reflected" },
  { name: "assessmentReceivedDate", label: "Assessment Received" },
];

const FORMAT1_DATE_FIELDS: { name: string; label: string }[] = [
  { name: "wharfageReceivedDate", label: "Wharfage Received" },
  { name: "wharfagePaidDate", label: "Wharfage Paid" },
  { name: "declarationDate", label: "Declaration Date" },
  { name: "stuffingCompletedDate", label: "Stuffing Completed" },
  { name: "loadingPermissionReceivedDate", label: "Loading Permission Received" },
  { name: "portChargesInvoiceRequestDate", label: "Port Charges Invoice Request" },
  { name: "portChargesInvoiceReceivedDate", label: "Port Charges Invoice Received" },
  { name: "physicalVerificationLocalDate", label: "Physical Verification (Local)" },
  { name: "portChargesReceivedDate", label: "Port Charges Received" },
  { name: "bondCancellationDate", label: "Bond Cancellation Date" },
  { name: "storingOrderRequestDate", label: "Storing Order/Drop-off Request" },
  { name: "storingOrderReceiveDate", label: "Storing Order/Drop-off Receive" },
  { name: "demurrageInvoiceRequestDate", label: "Demurrage Invoice Request" },
  { name: "demurrageInvoicePaidDate", label: "Demurrage Invoice Paid" },
  { name: "emptyContainerReturnedOffloadedDate", label: "Empty Container Returned/Offloaded" },
];

export function ShipmentDsrModal({
  action,
  shipmentLabel,
  initialValues,
  extended,
}: {
  action: (formData: FormData) => Promise<void>;
  shipmentLabel: string;
  initialValues?: Values;
  extended?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const v = initialValues ?? {};

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-accent hover:underline">
        Edit
      </button>
      {open && (
        <Modal title={`Shipment DSR — ${shipmentLabel}`} onClose={() => setOpen(false)} maxWidthClassName="max-w-4xl">
          <form action={action} onSubmit={() => setOpen(false)} className="flex flex-col gap-4">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Reference &amp; Cargo</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Field label="Customer Ref. No"><input name="customerRefNo" defaultValue={v.customerRefNo ?? ""} /></Field>
                <Field label="Current Status"><input name="currentStatus" defaultValue={v.currentStatus ?? ""} /></Field>
                <Field label="Destination"><input name="destinationText" defaultValue={v.destinationText ?? ""} /></Field>
                <Field label="Border Point"><input name="borderPoint" defaultValue={v.borderPoint ?? ""} /></Field>
                <Field label="Invoice Number"><input name="invoiceNumber" defaultValue={v.invoiceNumber ?? ""} /></Field>
                <Field label="Total no. of PCS"><input name="totalPcs" type="number" min="0" defaultValue={v.totalPcs ?? ""} /></Field>
                <Field label="Cargo Desc"><input name="cargoDesc" defaultValue={v.cargoDesc ?? ""} /></Field>
                <Field label="Weight"><input name="weight" type="number" step="0.01" defaultValue={v.weight ?? ""} /></Field>
                <Field label="Size"><input name="size" defaultValue={v.size ?? ""} /></Field>
                <Field label="Line Name"><input name="lineName" defaultValue={v.lineName ?? ""} /></Field>
                <Field label="Truck/Trailer No"><input name="truckTrailerNo" defaultValue={v.truckTrailerNo ?? ""} /></Field>
                {extended && (
                  <>
                    <Field label="Package Type"><input name="packageType" defaultValue={v.packageType ?? ""} /></Field>
                    <Field label="Cargo Terminal"><input name="cargoTerminal" defaultValue={v.cargoTerminal ?? ""} /></Field>
                    <Field label="Delivery Note"><input name="deliveryNote" defaultValue={v.deliveryNote ?? ""} /></Field>
                    <Field label="Shipment Type"><input name="shipmentType" defaultValue={v.shipmentType ?? ""} /></Field>
                  </>
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Clearance Milestones</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {DATE_FIELDS.map((f) => (
                  <Field key={f.name} label={f.label}>
                    <input name={f.name} type="date" defaultValue={v[f.name] ?? ""} />
                  </Field>
                ))}
                {extended && FORMAT1_DATE_FIELDS.map((f) => (
                  <Field key={f.name} label={f.label}>
                    <input name={f.name} type="date" defaultValue={v[f.name] ?? ""} />
                  </Field>
                ))}
              </div>
            </div>

            <Field label="Comments">
              <input name="comments" defaultValue={v.comments ?? ""} />
            </Field>

            <div className="flex justify-end gap-2 border-t border-border-soft pt-3">
              <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                Cancel
              </button>
              <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
                Save
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
