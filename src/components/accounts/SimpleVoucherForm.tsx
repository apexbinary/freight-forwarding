"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

type Option = { value: string; label: string };

export function SimpleVoucherForm({
  action,
  organizations,
  currencies,
  onSuccess,
}: {
  action: (
    prevState: { error?: string; path?: string } | undefined,
    formData: FormData
  ) => Promise<{ error?: string; path?: string } | undefined>;
  organizations: Option[];
  currencies: Option[];
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);

  useEffect(() => {
    if (state?.path) {
      onSuccess?.();
      router.push(state.path);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Organization *</label>
        <select name="orgId" required defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {organizations.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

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
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Amount *</label>
        <input name="amount" type="number" step="0.01" required />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Remarks</label>
        <input name="remarks" />
      </div>

      {state?.error && <p className="col-span-full text-sm text-danger">{state.error}</p>}

      <div className="col-span-full">
        <button
          type="submit"
          disabled={pending}
          className="mt-2 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
