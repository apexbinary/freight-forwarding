"use client";

import { useActionState, useState } from "react";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string };

export function PaymentRequestModal({
  action,
  orgs,
  currencies,
  bookings,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  orgs: Option[];
  currencies: Option[];
  bookings: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
        Create Payment Request
      </button>
      {open && (
        <Modal title="Create Payment Request" onClose={() => setOpen(false)}>
          <form action={formAction} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Account *</label>
              <select name="orgId" required defaultValue="">
                <option value="" disabled>Select…</option>
                {orgs.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-dim">Currency *</label>
                <select name="currencyId" required defaultValue="">
                  <option value="" disabled>Select…</option>
                  {currencies.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-dim">Amount *</label>
                <input name="amount" type="number" step="0.01" required />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Shipment/Booking</label>
              <select name="bookingId" defaultValue="">
                <option value="">—</option>
                {bookings.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Narration</label>
              <input name="narration" />
            </div>

            {state?.error && <p className="text-sm text-danger">{state.error}</p>}

            <div className="flex justify-end gap-2 border-t border-border-soft pt-3">
              <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                Cancel
              </button>
              <button type="submit" disabled={pending} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60">
                {pending ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
