"use client";

import { useActionState } from "react";

type Option = { value: string; label: string };

export function AllocationForm({
  action,
  invoices,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  invoices: Option[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  if (invoices.length === 0) {
    return <p className="text-sm text-text-faint">No open invoices for this organization.</p>;
  }

  return (
    <form action={formAction} className="flex max-w-xl flex-wrap items-end gap-2">
      <div className="flex flex-1 flex-col gap-1">
        <label className="text-xs text-text-dim">Invoice</label>
        <select name="invoiceVoucherId" required defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {invoices.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Amount</label>
        <input name="amount" type="number" step="0.01" required className="w-32" />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-accent px-3 py-1.5 text-sm text-white disabled:opacity-60"
      >
        {pending ? "Allocating…" : "Allocate"}
      </button>
      {state?.error && <p className="w-full text-sm text-danger">{state.error}</p>}
    </form>
  );
}
