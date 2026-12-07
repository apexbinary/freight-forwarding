"use client";

import { useActionState, useState } from "react";

type Option = { value: string; label: string };

type Values = {
  employeeCode?: string;
  name?: string;
  branchId?: string | null;
  status?: string;
  displayName?: string | null;
  employeeType?: string | null;
  employmentStatus?: string | null;
  designation?: string | null;
  department?: string | null;
  departmentHeadId?: string | null;

  firstName?: string | null;
  middleName?: string | null;
  lastName?: string | null;
  dateOfBirth?: string | null;
  email?: string | null;
  phone?: string | null;
  phoneNo?: string | null;
  personalWebsite?: string | null;
  gender?: string | null;
  maritalStatus?: string | null;
  nationality?: string | null;

  annualLeaveDays?: number | string | null;
  casualLeaveDays?: number | string | null;
  emergencyLeaveDays?: number | string | null;
  sickLeaveDays?: number | string | null;
  otherLeaveDays?: number | string | null;

  officeMobileNo?: string | null;
  officePhoneNo?: string | null;
  officeEmailId?: string | null;
  joiningDate?: string | null;
  grade?: string | null;
  molId?: string | null;
  bankRoutingCode?: string | null;
  ibanNo?: string | null;
  uanNo?: string | null;
  panNo?: string | null;
  bankName?: string | null;
  bankAccountName?: string | null;
  remarks?: string | null;

  monthlySalary?: string | null;
};

const TABS = [
  "Personal Details",
  "Leave Details",
  "Employee Details",
  "Education Details",
  "Address",
  "Documents",
  "Work Experience",
  "Account Details",
  "Bank",
  "Salary",
] as const;

// 04-reference-field-inventory.md H1 — these 6 tabs were empty grids in
// the reference app with no column list given, so nothing is built for
// them here rather than inventing a shape.
const UNCONFIRMED_TABS = new Set(["Education Details", "Address", "Documents", "Work Experience", "Account Details"]);

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-text-dim">
        {label}
        {required && " *"}
      </label>
      {children}
    </div>
  );
}

export function EmployeeForm({
  action,
  initialValues,
  editingCode,
  branches,
  departmentHeadOptions,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  initialValues?: Values;
  editingCode?: boolean;
  branches: Option[];
  departmentHeadOptions: Option[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Personal Details");
  const v = initialValues ?? {};

  const gridCls = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {/* Profile header — always visible above the tabs, matching the
          reference app's Create / Employee Profile form (04 H1). */}
      <div className={gridCls}>
        <Field label="Code" required>
          <input name="employeeCode" defaultValue={v.employeeCode} required disabled={editingCode} />
        </Field>
        <Field label="Name" required>
          <input name="name" defaultValue={v.name} required />
        </Field>
        <Field label="Branch">
          <select name="branchId" defaultValue={v.branchId ?? ""}>
            <option value="">Select…</option>
            {branches.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status" required>
          <select name="status" defaultValue={v.status ?? "ACTIVE"} required>
            <option value="ACTIVE">Active</option>
            <option value="INVALID">Invalid</option>
            <option value="BLOCK">Block</option>
          </select>
        </Field>
        <Field label="Display Name" required>
          <input name="displayName" defaultValue={v.displayName ?? ""} required />
        </Field>
        {/* TODO(04 H1): Employee Type / Employment Status option lists aren't
            enumerated beyond "dropdown" — free text in place of invented options. */}
        <Field label="Employee Type" required>
          <input name="employeeType" defaultValue={v.employeeType ?? ""} required />
        </Field>
        <Field label="Employment Status">
          <input name="employmentStatus" defaultValue={v.employmentStatus ?? ""} />
        </Field>
        <Field label="Designation">
          <input name="designation" defaultValue={v.designation ?? ""} />
        </Field>
        <Field label="Department">
          <input name="department" defaultValue={v.department ?? ""} />
        </Field>
        <Field label="Department Head">
          <select name="departmentHeadId" defaultValue={v.departmentHeadId ?? ""}>
            <option value="">Select…</option>
            {departmentHeadOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* Tab strip — all panels stay mounted (just hidden) so switching
          tabs before Save never drops a field's value. */}
      <div className="border-b border-border">
        <nav className="-mb-px flex flex-wrap gap-1">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-t-md border border-b-0 px-3 py-1.5 text-sm ${
                activeTab === tab
                  ? "border-border bg-bg-1 text-text"
                  : "border-transparent text-text-dim hover:text-text"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      <div hidden={activeTab !== "Personal Details"} className={gridCls}>
        <Field label="First Name">
          <input name="firstName" defaultValue={v.firstName ?? ""} />
        </Field>
        <Field label="Middle Name">
          <input name="middleName" defaultValue={v.middleName ?? ""} />
        </Field>
        <Field label="Last Name">
          <input name="lastName" defaultValue={v.lastName ?? ""} />
        </Field>
        <Field label="Date of Birth">
          <input type="date" name="dateOfBirth" defaultValue={v.dateOfBirth ?? ""} />
        </Field>
        <Field label="Mobile No">
          <input name="phone" defaultValue={v.phone ?? ""} />
        </Field>
        <Field label="Phone No">
          <input name="phoneNo" defaultValue={v.phoneNo ?? ""} />
        </Field>
        <Field label="Email ID">
          <input type="email" name="email" defaultValue={v.email ?? ""} />
        </Field>
        <Field label="Personal Website">
          <input name="personalWebsite" defaultValue={v.personalWebsite ?? ""} />
        </Field>
        {/* TODO(04 H1): Gender/Marital Status option lists aren't enumerated
            beyond Gender's default (Male). */}
        <Field label="Gender">
          <input name="gender" defaultValue={v.gender ?? "Male"} />
        </Field>
        <Field label="Marital Status">
          <input name="maritalStatus" defaultValue={v.maritalStatus ?? ""} />
        </Field>
        <Field label="Nationality">
          <input name="nationality" defaultValue={v.nationality ?? ""} />
        </Field>
      </div>

      <div hidden={activeTab !== "Leave Details"} className={gridCls}>
        <Field label="Annual Leave">
          <input type="number" name="annualLeaveDays" defaultValue={v.annualLeaveDays ?? ""} />
        </Field>
        <Field label="Casual Leave">
          <input type="number" name="casualLeaveDays" defaultValue={v.casualLeaveDays ?? ""} />
        </Field>
        <Field label="Emergency Leave">
          <input type="number" name="emergencyLeaveDays" defaultValue={v.emergencyLeaveDays ?? ""} />
        </Field>
        <Field label="Sick Leave">
          <input type="number" name="sickLeaveDays" defaultValue={v.sickLeaveDays ?? ""} />
        </Field>
        <Field label="Other Leaves">
          <input type="number" name="otherLeaveDays" defaultValue={v.otherLeaveDays ?? ""} />
        </Field>
      </div>

      <div hidden={activeTab !== "Employee Details"} className={gridCls}>
        <Field label="Office Mobile No">
          <input name="officeMobileNo" defaultValue={v.officeMobileNo ?? ""} />
        </Field>
        <Field label="Office Phone No">
          <input name="officePhoneNo" defaultValue={v.officePhoneNo ?? ""} />
        </Field>
        <Field label="Office Email ID">
          <input type="email" name="officeEmailId" defaultValue={v.officeEmailId ?? ""} />
        </Field>
        <Field label="Date of Join">
          <input type="date" name="joiningDate" defaultValue={v.joiningDate ?? ""} />
        </Field>
        <Field label="Grade">
          <input name="grade" defaultValue={v.grade ?? ""} />
        </Field>
        <Field label="MOL ID">
          <input name="molId" defaultValue={v.molId ?? ""} />
        </Field>
        <Field label="Bank Routing Code">
          <input name="bankRoutingCode" defaultValue={v.bankRoutingCode ?? ""} />
        </Field>
        <Field label="IBAN No">
          <input name="ibanNo" defaultValue={v.ibanNo ?? ""} />
        </Field>
        <Field label="UAN No">
          <input name="uanNo" defaultValue={v.uanNo ?? ""} />
        </Field>
        <Field label="PAN No">
          <input name="panNo" defaultValue={v.panNo ?? ""} />
        </Field>
        <Field label="Bank Name">
          <input name="bankName" defaultValue={v.bankName ?? ""} />
        </Field>
        <Field label="Bank Account Name">
          <input name="bankAccountName" defaultValue={v.bankAccountName ?? ""} />
        </Field>
        <div className="sm:col-span-2 lg:col-span-4">
          <Field label="Remarks">
            <input name="remarks" defaultValue={v.remarks ?? ""} />
          </Field>
        </div>
        <p className="text-xs text-text-faint sm:col-span-2 lg:col-span-4">
          TODO: "Role&apos;s" (per-employee module access, a two-list selector in the reference app) isn&apos;t wired in here
          yet — it would need Employee linked to a User/UserModuleAccess row, a bigger change than this pass covers.
        </p>
      </div>

      {Array.from(UNCONFIRMED_TABS).map((tab) => (
        <div key={tab} hidden={activeTab !== tab}>
          <p className="text-sm text-text-faint">
            Not yet available — the reference app&apos;s grid for this tab was empty with no column list to confirm
            (04-reference-field-inventory.md, Employee Master H1).
          </p>
        </div>
      ))}

      <div hidden={activeTab !== "Salary"}>
        <p className="text-sm text-text-faint">
          Salary is handled on the Pay Roll screen (<code>/hr/payroll</code>) rather than here — the reference app&apos;s
          Salary tab just opens a Batch Code field and the same Earnings/Deductions/Net Amount grid that screen already
          covers.
        </p>
      </div>

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
