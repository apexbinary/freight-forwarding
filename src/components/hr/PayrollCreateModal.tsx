"use client";

import { useActionState, useRef, useState, type ReactNode } from "react";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string };
type EmployeeOption = Option & {
  branchId?: string | null;
  bankAccountName?: string | null;
  casualLeaveDays?: number | null;
  annualLeaveDays?: number | null;
  sickLeaveDays?: number | null;
  monthlySalary?: string | null;
};

type InitialValues = {
  employeeId?: string;
  acName?: string | null;
  branchId?: string | null;
  salaryDate?: string;
  salaryMonth?: string;
  clDays?: number | string | null;
  plDays?: number | string | null;
  slDays?: number | string | null;
  workingDays?: number | string | null;
  drCr?: string | null;
  currencyId?: string | null;
  amount?: number | string | null;
  paymentType?: string | null;
  remarks?: string | null;
};

const DR_CR_OPTIONS = ["Dr(+)", "Cr(-)"];
const PAYMENT_TYPE_OPTIONS = ["Cash", "Bank Transfer", "Cheque"];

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
      <label className="flex w-32 shrink-0 items-start justify-end gap-1 pt-2 text-right text-sm text-text-dim">
        {required && <span className="text-danger">*</span>}
        <span>{label}</span>
      </label>
      <div className="min-w-0 flex-1 [&>input]:w-full [&>select]:w-full">{children}</div>
    </div>
  );
}

function PayrollFields({
  employees,
  branches,
  currencies,
  defaultCurrencyId,
  initialValues,
}: {
  employees: EmployeeOption[];
  branches: Option[];
  currencies: Option[];
  defaultCurrencyId?: string;
  initialValues?: InitialValues;
}) {
  const branchRef = useRef<HTMLSelectElement>(null);
  const acNameRef = useRef<HTMLInputElement>(null);
  const clDaysRef = useRef<HTMLInputElement>(null);
  const plDaysRef = useRef<HTMLInputElement>(null);
  const slDaysRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const workingDaysRef = useRef<HTMLInputElement>(null);

  function handleSalaryMonthChange(e: React.ChangeEvent<HTMLInputElement>) {
    const monthRaw = e.target.value; // "YYYY-MM"
    if (!monthRaw || !workingDaysRef.current) return;
    const [year, month] = monthRaw.split("-").map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    workingDaysRef.current.value = String(daysInMonth);
  }

  function handleEmployeeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const employee = employees.find((x) => x.value === e.target.value);
    if (!employee) return;
    if (branchRef.current && employee.branchId) branchRef.current.value = employee.branchId;
    if (acNameRef.current) acNameRef.current.value = employee.bankAccountName ?? "";
    if (clDaysRef.current) clDaysRef.current.value = employee.casualLeaveDays != null ? String(employee.casualLeaveDays) : "";
    if (plDaysRef.current) plDaysRef.current.value = employee.annualLeaveDays != null ? String(employee.annualLeaveDays) : "";
    if (slDaysRef.current) slDaysRef.current.value = employee.sickLeaveDays != null ? String(employee.sickLeaveDays) : "";
    if (amountRef.current) amountRef.current.value = employee.monthlySalary ?? "";
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-x-4 gap-y-3">
        <Field label="Employee Name" required>
          <select name="employeeId" required defaultValue={initialValues?.employeeId ?? ""} onChange={handleEmployeeChange}>
            <option value="" disabled>-Select-</option>
            {employees.map((e) => (
              <option key={e.value} value={e.value}>{e.label}</option>
            ))}
          </select>
        </Field>
        <Field label="A/c Name">
          <input ref={acNameRef} disabled placeholder="—" defaultValue={initialValues?.acName ?? ""} />
        </Field>
        <Field label="Branch" required>
          <select name="branchId" required ref={branchRef} defaultValue={initialValues?.branchId ?? ""}>
            <option value="" disabled>-Select-</option>
            {branches.map((b) => (
              <option key={b.value} value={b.value}>{b.label}</option>
            ))}
          </select>
        </Field>

        <Field label="Salary Date" required>
          <input name="salaryDate" type="date" required defaultValue={initialValues?.salaryDate ?? ""} />
        </Field>
        <Field label="Salary Month" required>
          <input
            name="salaryMonth"
            type="month"
            required
            defaultValue={initialValues?.salaryMonth ?? ""}
            onChange={handleSalaryMonthChange}
          />
        </Field>
        <Field label="No. of CL">
          <input name="clDays" type="number" min="0" ref={clDaysRef} defaultValue={initialValues?.clDays ?? ""} />
        </Field>

        <Field label="No. of PL">
          <input name="plDays" type="number" min="0" ref={plDaysRef} defaultValue={initialValues?.plDays ?? ""} />
        </Field>
        <Field label="No. of SL">
          <input name="slDays" type="number" min="0" ref={slDaysRef} defaultValue={initialValues?.slDays ?? ""} />
        </Field>
        <Field label="No Of Working Day" required>
          <input
            name="workingDays"
            type="number"
            min="0"
            required
            ref={workingDaysRef}
            defaultValue={initialValues?.workingDays ?? ""}
          />
        </Field>

        <Field label="Dr / Cr" required>
          <select name="drCr" required defaultValue={initialValues?.drCr ?? DR_CR_OPTIONS[0]}>
            {DR_CR_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field label="Currency" required>
          <select name="currencyId" required defaultValue={initialValues?.currencyId ?? defaultCurrencyId ?? ""}>
            <option value="" disabled>-Select-</option>
            {currencies.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="FCY Salary Amount" required>
          <input
            name="amount"
            type="number"
            step="0.01"
            min="0"
            required
            ref={amountRef}
            defaultValue={initialValues?.amount ?? ""}
          />
        </Field>

        <Field label="Payment Type">
          <select name="paymentType" defaultValue={initialValues?.paymentType ?? PAYMENT_TYPE_OPTIONS[0]}>
            {PAYMENT_TYPE_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Remarks">
        <textarea name="remarks" rows={3} className="w-full" defaultValue={initialValues?.remarks ?? ""} />
      </Field>
    </>
  );
}

export function PayrollCreateModal({
  action,
  employees,
  branches,
  currencies,
  defaultCurrencyId,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  employees: EmployeeOption[];
  branches: Option[];
  currencies: Option[];
  defaultCurrencyId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
        Create
      </button>
      {open && (
        <Modal title="Payroll" onClose={() => setOpen(false)} maxWidthClassName="max-w-5xl">
          <form action={formAction} className="flex flex-col gap-3">
            <PayrollFields employees={employees} branches={branches} currencies={currencies} defaultCurrencyId={defaultCurrencyId} />

            {state?.error && <p className="pl-[9.75rem] text-sm text-danger">{state.error}</p>}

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

export function PayrollEditModal({
  action,
  employees,
  branches,
  currencies,
  defaultCurrencyId,
  initialValues,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  employees: EmployeeOption[];
  branches: Option[];
  currencies: Option[];
  defaultCurrencyId?: string;
  initialValues: InitialValues;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-accent hover:underline">
        Edit
      </button>
      {open && (
        <Modal title="Payroll" onClose={() => setOpen(false)} maxWidthClassName="max-w-5xl">
          <form action={formAction} className="flex flex-col gap-3">
            <PayrollFields
              employees={employees}
              branches={branches}
              currencies={currencies}
              defaultCurrencyId={defaultCurrencyId}
              initialValues={initialValues}
            />

            {state?.error && <p className="pl-[9.75rem] text-sm text-danger">{state.error}</p>}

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
