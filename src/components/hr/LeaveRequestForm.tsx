"use client";

import { useActionState } from "react";

type Option = { value: string; label: string };

const LEAVE_TYPES = ["CASUAL", "SICK", "EARNED", "UNPAID"] as const;
const LEAVE_STATUSES = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;

export function LeaveRequestForm({
  action,
  employees,
  branches,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  employees: Option[];
  branches: Option[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="mb-6 grid max-w-4xl grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <select name="employeeId" required defaultValue="">
        <option value="" disabled>
          Employee (Name)…
        </option>
        {employees.map((e) => (
          <option key={e.value} value={e.value}>
            {e.label}
          </option>
        ))}
      </select>
      <select name="branchId" required defaultValue="">
        <option value="" disabled>
          Branch…
        </option>
        {branches.map((b) => (
          <option key={b.value} value={b.value}>
            {b.label}
          </option>
        ))}
      </select>
      <select name="departmentHeadId" defaultValue="">
        <option value="">Department Head…</option>
        {employees.map((e) => (
          <option key={e.value} value={e.value}>
            {e.label}
          </option>
        ))}
      </select>
      <select name="leaveType" required defaultValue="">
        <option value="" disabled>
          Type of Leave…
        </option>
        {LEAVE_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>

      <label className="flex flex-col text-xs text-text-dim">
        Leave Period Requested From
        <input name="fromDate" type="date" required />
      </label>
      <label className="flex flex-col text-xs text-text-dim">
        Leave Period Requested To
        <input name="toDate" type="date" required />
      </label>
      <label className="flex flex-col text-xs text-text-dim">
        No of Days
        <input name="noOfDays" type="number" min="0" />
      </label>
      <label className="flex flex-col text-xs text-text-dim">
        Date of Return To Work
        <input name="dateOfReturnToWork" type="date" />
      </label>

      <label className="flex flex-col text-xs text-text-dim">
        CL Available Days
        <input name="clAvailableDays" type="number" min="0" />
      </label>
      <label className="flex flex-col text-xs text-text-dim">
        Annual Available Days
        <input name="annualAvailableDays" type="number" min="0" />
      </label>
      <select name="leaveStatus" defaultValue="PENDING">
        {LEAVE_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-xs text-text-dim">
        <input name="salaryAdvanceRequired" type="checkbox" value="true" />
        Salary Advance Required
      </label>

      <input name="contactDetail" placeholder="Contact Detail" className="sm:col-span-2" />
      <input name="reason" placeholder="Reason" className="sm:col-span-2" />
      <input name="remarks" placeholder="Remarks" className="sm:col-span-2 lg:col-span-3" />

      <button type="submit" disabled={pending} className="rounded-md bg-accent px-3 py-1.5 text-sm text-white disabled:opacity-60">
        {pending ? "Submitting…" : "Apply"}
      </button>
      {state?.error && <p className="col-span-full text-sm text-danger">{state.error}</p>}
    </form>
  );
}
