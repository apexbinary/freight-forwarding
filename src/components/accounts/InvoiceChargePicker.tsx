"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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
  onSuccess,
}: {
  action: (
    prevState: { error?: string; path?: string } | undefined,
    formData: FormData
  ) => Promise<{ error?: string; path?: string } | undefined>;
  bookingId: string;
  rateField: "saleRate" | "costRate";
  charges: ChargeRow[];
  currencies: Option[];
  vendors?: Option[];
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (state?.path) {
      onSuccess?.();
      router.push(state.path);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((s) => (s.size === charges.length ? new Set() : new Set(charges.map((c) => c.id))));
  }

  const totalsByCurrency = new Map<string, number>();
  for (const c of charges) {
    if (!selected.has(c.id)) continue;
    const amount = Number(c.qty) * Number(c.rate);
    totalsByCurrency.set(c.currencyCode, (totalsByCurrency.get(c.currencyCode) ?? 0) + amount);
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="bookingId" value={bookingId} />

      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Invoice Details</div>
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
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
      </div>

      <div className="rounded-md border border-border">
        <div className="flex items-center justify-between bg-accent/20 px-3 py-1.5">
          <span className="text-sm font-medium text-text">Charge Lines</span>
          {charges.length > 0 && (
            <span className="text-xs text-text-dim">
              {selected.size} of {charges.length} selected
            </span>
          )}
        </div>

        {charges.length === 0 ? (
          <p className="p-3 text-sm text-text-faint">No un-invoiced charges on this booking.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-text-faint">
              <tr>
                <th className="w-10 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selected.size === charges.length}
                    onChange={toggleAll}
                    className="h-4 w-4"
                    aria-label="Select all charges"
                  />
                </th>
                <th className="px-3 py-2">Charge</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Rate</th>
                <th className="px-3 py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {charges.map((c) => (
                <tr
                  key={c.id}
                  className={`border-t border-border-soft text-text ${selected.has(c.id) ? "bg-accent/5" : ""}`}
                >
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      name="chargeIds"
                      value={c.id}
                      checked={selected.has(c.id)}
                      onChange={() => toggle(c.id)}
                      className="h-4 w-4"
                    />
                  </td>
                  <td className="px-3 py-2 font-medium">{c.label}</td>
                  <td className="px-3 py-2 text-right text-text-dim">{c.qty}</td>
                  <td className="px-3 py-2 text-right text-text-dim">
                    {c.currencyCode} {c.rate}
                  </td>
                  <td className="px-3 py-2 text-right text-text-dim">
                    {c.currencyCode} {(Number(c.qty) * Number(c.rate)).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {Array.from(totalsByCurrency.entries()).map(([currencyCode, total]) => (
                <tr key={currencyCode} className="border-t border-border bg-bg-2 font-semibold text-text">
                  <td className="px-3 py-2" colSpan={4}>
                    Total ({currencyCode})
                  </td>
                  <td className="px-3 py-2 text-right">{total.toFixed(2)}</td>
                </tr>
              ))}
            </tfoot>
          </table>
        )}
      </div>

      {state?.error && (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending || selected.size === 0}
        className="w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Saving…" : `Generate Voucher${selected.size > 0 ? ` (${selected.size})` : ""}`}
      </button>
    </form>
  );
}
