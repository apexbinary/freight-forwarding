"use client";

import { useActionState } from "react";

type Option = { value: string; label: string };

const LEAVE_TYPES = ["CASUAL", "SICK", "EARNED", "UNPAID"] as const;

export function LeaveRequestForm({
  action,
  employees,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  employees: Option[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="mb-6 flex max-w-3xl flex-wrap items-end gap-2">
      <select name="employeeId" required defaultValue="">
        <option value="" disabled>
          Employee…
        </option>
        {employees.map((e) => (
          <option key={e.value} value={e.value}>
            {e.label}
          </option>
        ))}
      </select>
      <select name="leaveType" required defaultValue="">
        <option value="" disabled>
          Type…
        </option>
        {LEAVE_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <input name="fromDate" type="date" required />
      <input name="toDate" type="date" required />
      <input name="reason" placeholder="Reason" className="flex-1" />
      <button type="submit" disabled={pending} className="rounded-md bg-accent px-3 py-1.5 text-sm text-white disabled:opacity-60">
        {pending ? "Submitting…" : "Apply"}
      </button>
      {state?.error && <p className="w-full text-sm text-danger">{state.error}</p>}
    </form>
  );
}
