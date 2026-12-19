"use client";

import { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { SimpleVoucherForm } from "@/components/accounts/SimpleVoucherForm";
import { InvoiceChargePicker } from "@/components/accounts/InvoiceChargePicker";

type Option = { value: string; label: string };
type ChargeRow = { id: string; label: string; currencyCode: string; qty: string; rate: string };
type BookingOption = { id: string; label: string };
type VoucherActionResult = { error?: string; path?: string } | undefined;

export function VoucherFormModal({
  label,
  isInvoice,
  rateField,
  simpleAction,
  invoiceAction,
  organizations,
  currencies,
  bookings,
  chargesByBooking,
  vendors,
  initialBookingId,
}: {
  label: string;
  isInvoice: boolean;
  rateField?: "saleRate" | "costRate";
  simpleAction?: (prevState: VoucherActionResult, formData: FormData) => Promise<VoucherActionResult>;
  invoiceAction?: (prevState: VoucherActionResult, formData: FormData) => Promise<VoucherActionResult>;
  organizations: Option[];
  currencies: Option[];
  bookings?: BookingOption[];
  chargesByBooking?: Record<string, ChargeRow[]>;
  vendors?: Option[];
  initialBookingId?: string;
}) {
  const [open, setOpen] = useState(Boolean(initialBookingId));
  const [bookingId, setBookingId] = useState(initialBookingId ?? "");

  function close() {
    setOpen(false);
    setBookingId("");
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
      >
        Create
      </button>

      {open && (
        <Modal title={`Create ${label}`} onClose={close} maxWidthClassName="max-w-4xl">
          {!isInvoice && simpleAction && (
            <SimpleVoucherForm action={simpleAction} organizations={organizations} currencies={currencies} onSuccess={close} />
          )}

          {isInvoice && !bookingId && (
            <div className="flex max-w-xl gap-2">
              <select value={bookingId} onChange={(e) => setBookingId(e.target.value)} className="flex-1">
                <option value="" disabled>
                  Select a booking…
                </option>
                {bookings?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isInvoice && bookingId && invoiceAction && rateField && (
            <div>
              <button onClick={() => setBookingId("")} className="mb-3 text-xs text-text-dim hover:text-text">
                ← Choose a different booking
              </button>
              <InvoiceChargePicker
                action={invoiceAction}
                bookingId={bookingId}
                rateField={rateField}
                charges={chargesByBooking?.[bookingId] ?? []}
                currencies={currencies}
                vendors={vendors}
                onSuccess={close}
              />
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
