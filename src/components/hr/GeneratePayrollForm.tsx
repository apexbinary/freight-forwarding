"use client";

import { useActionState, useState } from "react";
import { Modal } from "@/components/common/Modal";

export function GeneratePayrollForm({
  action,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text hover:bg-bg-2"
      >
        Generate Payroll
      </button>
      {open && (
        <Modal title="Generate Payroll" onClose={() => setOpen(false)} maxWidthClassName="max-w-sm">
          <form action={formAction} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Month *</label>
              <input name="month" type="month" required />
            </div>

            {state?.error && <p className="text-sm text-danger">{state.error}</p>}

            <div className="flex justify-end gap-2 border-t border-border-soft pt-3">
              <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                Cancel
              </button>
              <button type="submit" disabled={pending} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60">
                {pending ? "Generating…" : "Generate Payroll"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
