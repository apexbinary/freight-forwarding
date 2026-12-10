"use client";

import { useActionState, useRef, useState, type ReactNode } from "react";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string; branchId?: string | null; departmentHeadId?: string | null };

const LEAVE_TYPES = [
  { value: "CASUAL", label: "Casual Leave" },
  { value: "SICK", label: "Sick Leave" },
  { value: "EARNED", label: "Earned Leave" },
  { value: "UNPAID", label: "Unpaid Leave" },
] as const;

const LEAVE_STATUSES = [
  { value: "PENDING", label: "Applied" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

type InitialValues = {
  employeeId?: string;
  branchId?: string;
  departmentHeadId?: string;
  leaveType?: string;
  fromDate?: string;
  toDate?: string;
  noOfDays?: number | string;
  dateOfReturnToWork?: string;
  clAvailableDays?: number | string;
  annualAvailableDays?: number | string;
  leaveStatus?: string;
  salaryAdvanceRequired?: boolean;
  contactDetail?: string;
  reason?: string;
  remarks?: string;
  employeeStatus?: string;
};

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <label className="flex w-44 shrink-0 items-start justify-end gap-1 pt-2 text-right text-sm text-text-dim">
        {required && <span className="text-danger">*</span>}
        <span>{label}</span>
      </label>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function YesNoToggle({ name, defaultValue = false }: { name: string; defaultValue?: boolean }) {
  const [value, setValue] = useState(defaultValue);

  return (
    <div className="inline-flex overflow-hidden rounded-md border border-border">
      <input type="hidden" name={name} value={value ? "true" : "false"} />
      <button
        type="button"
        onClick={() => setValue(true)}
        className={`px-4 py-1.5 text-sm font-medium ${value ? "bg-success text-white" : "text-accent"}`}
      >
        Yes
      </button>
      <button
        type="button"
        onClick={() => setValue(false)}
        className={`px-4 py-1.5 text-sm font-medium ${!value ? "bg-success text-white" : "text-text-dim"}`}
      >
        No
      </button>
    </div>
  );
}

function LeaveRequestFields({
  employees,
  branches,
  initialValues,
  mode,
}: {
  employees: Option[];
  branches: Option[];
  initialValues?: InitialValues;
  mode: "create" | "edit";
}) {
  const branchRef = useRef<HTMLSelectElement>(null);
  const departmentHeadRef = useRef<HTMLSelectElement>(null);
  const fromDateRef = useRef<HTMLInputElement>(null);
  const toDateRef = useRef<HTMLInputElement>(null);
  const noOfDaysRef = useRef<HTMLInputElement>(null);

  function handleEmployeeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const employee = employees.find((x) => x.value === e.target.value);
    if (!employee) return;
    if (branchRef.current && employee.branchId) branchRef.current.value = employee.branchId;
    if (departmentHeadRef.current) departmentHeadRef.current.value = employee.departmentHeadId ?? "";
  }

  function recalcNoOfDays() {
    const from = fromDateRef.current?.value;
    const to = toDateRef.current?.value;
    if (!from || !to || !noOfDaysRef.current) return;
    const days = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1;
    if (days > 0) noOfDaysRef.current.value = String(days);
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Field label="Name" required>
          <select name="employeeId" required defaultValue={initialValues?.employeeId ?? ""} onChange={handleEmployeeChange}>
            <option value="" disabled>Select…</option>
            {employees.map((e) => (
              <option key={e.value} value={e.value}>{e.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Branch" required>
          <select name="branchId" required ref={branchRef} defaultValue={initialValues?.branchId ?? ""}>
            <option value="" disabled>Select…</option>
            {branches.map((b) => (
              <option key={b.value} value={b.value}>{b.label}</option>
            ))}
          </select>
        </Field>
      </div>

      {mode === "edit" && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field label="Status" required>
            <select disabled defaultValue={initialValues?.employeeStatus === "INACTIVE" ? "Inactive" : "Active"}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </Field>
          <div />
        </div>
      )}

      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Field label="Leave Period Requested From" required>
          <input name="fromDate" type="date" required ref={fromDateRef} defaultValue={initialValues?.fromDate ?? ""} onChange={recalcNoOfDays} />
        </Field>
        <Field label="To" required>
          <input name="toDate" type="date" required ref={toDateRef} defaultValue={initialValues?.toDate ?? ""} onChange={recalcNoOfDays} />
        </Field>

        <Field label="No of Days">
          <input name="noOfDays" type="number" min="0" ref={noOfDaysRef} defaultValue={initialValues?.noOfDays ?? ""} />
        </Field>
        <Field label="Date of Return To Work">
          <input name="dateOfReturnToWork" type="date" defaultValue={initialValues?.dateOfReturnToWork ?? ""} />
        </Field>

        <Field label="Type of Leave">
          <select name="leaveType" required defaultValue={initialValues?.leaveType ?? ""}>
            <option value="" disabled>Select…</option>
            {LEAVE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Salary Advance Required">
          <YesNoToggle name="salaryAdvanceRequired" defaultValue={initialValues?.salaryAdvanceRequired ?? false} />
        </Field>
      </div>

      <Field label="Contact Detail">
        <textarea name="contactDetail" rows={3} className="w-full" defaultValue={initialValues?.contactDetail ?? ""} />
      </Field>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Field label="Department Head">
          <select name="departmentHeadId" ref={departmentHeadRef} defaultValue={initialValues?.departmentHeadId ?? ""}>
            <option value="">-Select-</option>
            {employees.map((e) => (
              <option key={e.value} value={e.value}>{e.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Leave Status" required>
          <select name="leaveStatus" defaultValue={initialValues?.leaveStatus ?? "PENDING"}>
            {LEAVE_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </Field>

        <Field label="CL Available Days">
          <input name="clAvailableDays" type="number" min="0" defaultValue={initialValues?.clAvailableDays ?? ""} />
        </Field>
        <Field label="Annual Available Days">
          <input name="annualAvailableDays" type="number" min="0" defaultValue={initialValues?.annualAvailableDays ?? ""} />
        </Field>
      </div>

      <Field label="Remarks">
        <textarea name="remarks" rows={3} className="w-full" defaultValue={initialValues?.remarks ?? ""} />
      </Field>

      <Field label="Reason">
        <input name="reason" defaultValue={initialValues?.reason ?? ""} />
      </Field>
    </>
  );
}

export function LeaveRequestForm({
  action,
  employees,
  branches,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  employees: Option[];
  branches: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
        Create
      </button>
      {open && (
        <Modal title="Apply for Leave" onClose={() => setOpen(false)} maxWidthClassName="max-w-4xl">
          <form action={formAction} className="flex flex-col gap-3">
            <LeaveRequestFields employees={employees} branches={branches} mode="create" />

            {state?.error && <p className="pl-[11.75rem] text-sm text-danger">{state.error}</p>}

            <div className="flex justify-end gap-2 border-t border-border-soft pt-3">
              <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                Cancel
              </button>
              <button type="submit" disabled={pending} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60">
                {pending ? "Submitting…" : "Apply"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

export function LeaveRequestEditModal({
  action,
  employees,
  branches,
  initialValues,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  employees: Option[];
  branches: Option[];
  initialValues: InitialValues;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-accent hover:underline">
        Edit
      </button>
      {open && (
        <Modal title="Leave Form Edit" onClose={() => setOpen(false)} maxWidthClassName="max-w-4xl">
          <form action={formAction} className="flex flex-col gap-3">
            <LeaveRequestFields employees={employees} branches={branches} initialValues={initialValues} mode="edit" />

            {state?.error && <p className="pl-[11.75rem] text-sm text-danger">{state.error}</p>}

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
