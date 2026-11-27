"use client";

import { useActionState } from "react";

export function GeneratePayrollForm({
  action,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="mb-6 flex items-end gap-2">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Month</label>
        <input name="month" type="month" required />
      </div>
      <button type="submit" disabled={pending} className="rounded-md bg-accent px-3 py-1.5 text-sm text-white disabled:opacity-60">
        {pending ? "Generating…" : "Generate Payroll"}
      </button>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
