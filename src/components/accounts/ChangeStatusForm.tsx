"use client";

import { useActionState } from "react";

export function ChangeStatusForm({
  action,
  currentStatus,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  currentStatus: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex items-end gap-2">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Change Status</label>
        <select name="status" defaultValue={currentStatus}>
          <option value="CREATED">Created</option>
          <option value="APPROVED">Approved</option>
          <option value="POSTED">Posted</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-accent px-3 py-1.5 text-sm text-white disabled:opacity-60"
      >
        {pending ? "Updating…" : "Update"}
      </button>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
