"use client";

import { useActionState } from "react";

type Option = { value: string; label: string };
type ChargeRow = {
  id: string;
  label: string;
  currencyCode: string;
  qty: string;
  rate: string;
};

export function InvoiceChargePicker({
  action,
  bookingId,
  charges,
  currencies,
  vendors,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  bookingId: string;
  rateField: "saleRate" | "costRate";
  charges: ChargeRow[];
  currencies: Option[];
  vendors?: Option[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="bookingId" value={bookingId} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {vendors && (
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Vendor *</label>
            <select name="orgId" required defaultValue="">
              <option value="" disabled>
                Select…
              </option>
              {vendors.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Currency *</label>
          <select name="currencyId" required defaultValue="">
            <option value="" disabled>
              Select…
            </option>
            {currencies.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-text-dim">Charge Lines</label>
        {charges.length === 0 ? (
          <p className="text-sm text-text-faint">No un-invoiced charges on this booking.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-text-faint">
              <tr>
                <th className="px-2 py-1"></th>
                <th className="px-2 py-1">Charge</th>
                <th className="px-2 py-1">Qty</th>
                <th className="px-2 py-1">Rate</th>
                <th className="px-2 py-1">Amount</th>
              </tr>
            </thead>
            <tbody>
              {charges.map((c) => (
                <tr key={c.id} className="border-t border-border-soft text-text">
                  <td className="px-2 py-1">
                    <input type="checkbox" name="chargeIds" value={c.id} className="h-4 w-4" />
                  </td>
                  <td className="px-2 py-1">{c.label}</td>
                  <td className="px-2 py-1">{c.qty}</td>
                  <td className="px-2 py-1">
                    {c.currencyCode} {c.rate}
                  </td>
                  <td className="px-2 py-1">
                    {c.currencyCode} {(Number(c.qty) * Number(c.rate)).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}

      <button
        type="submit"
        disabled={pending || charges.length === 0}
        className="mt-2 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Generate Voucher"}
      </button>
    </form>
  );
}
