"use client";

import { useActionState } from "react";

type Option = { value: string; label: string };

const SAMPLE_CSV = "EMP001,50000,2000\nEMP002,45000,1500\n";

export function SalaryUploadForm({
  action,
  divisions,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  divisions: Option[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="mb-6 flex max-w-2xl flex-col gap-3">
      <a
        href={`data:text/csv;charset=utf-8,${encodeURIComponent("employeeCode,earnings,deductions\n" + SAMPLE_CSV)}`}
        download="salary-upload-sample.csv"
        className="w-fit text-xs text-accent hover:underline"
      >
        Download Sample Format
      </a>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Salary Date *</label>
          <input name="salaryDate" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Period *</label>
          <input name="period" required placeholder="e.g. 202612(DEC)" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Currency</label>
          <input value="INR" disabled />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Ex.Rate *</label>
          <input name="exRate" type="number" step="0.0001" required defaultValue="1" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Category</label>
          <select name="category" defaultValue="GENERAL">
            <option value="GENERAL">GENERAL</option>
            <option value="MANAGEMENT">MANAGEMENT</option>
            <option value="CONTRACT">CONTRACT</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Division</label>
          <select name="divisionId" defaultValue="">
            <option value="">—</option>
            {divisions.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Narration</label>
        <input name="narration" placeholder="e.g. December 2026 salary upload" />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Remarks</label>
        <textarea name="remarks" rows={2} />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">
          Salary Rows — one per line: <code>employeeCode,earnings,deductions</code>
        </label>
        <textarea name="rows" rows={8} placeholder={SAMPLE_CSV} className="font-mono text-xs" />
      </div>

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
