"use client";

import { useActionState, useRef } from "react";

const GROUPS: { label: string; items: string[] }[] = [
  {
    label: "Master Data",
    items: ["COA", "Employee", "Organization", "Organization Address", "Organization Contacts", "Payroll"],
  },
  {
    label: "Reports",
    items: [
      "Balance Sheet Summary",
      "Customer Aging Summary",
      "Invoice and Credit Note",
      "Job List",
      "Profit and Loss Summary",
      "Purchase Invoice and Credit Note",
      "Quotation List",
      "Shipment List",
      "Supplier Aging Summary",
      "Trial Balance List",
    ],
  },
  {
    label: "Transactions",
    items: ["AP Outstanding", "AR Outstanding", "GL Journal", "VAT IN", "VAT OUT"],
  },
];

export function BackupExportForm({
  action,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  function toggleAll(checked: boolean) {
    const form = formRef.current;
    if (!form) return;
    form.querySelectorAll<HTMLInputElement>('input[name="categories"]').forEach((cb) => {
      cb.checked = checked;
    });
  }

  return (
    <form ref={formRef} action={formAction} className="mb-6 flex flex-col gap-4">
      <label className="flex w-fit items-center gap-2 text-sm font-medium text-text">
        <input type="checkbox" onChange={(e) => toggleAll(e.target.checked)} />
        Select All
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        {GROUPS.map((group) => (
          <div key={group.label} className="rounded-lg border border-border-soft bg-bg-1 p-3">
            <div className="mb-2 text-xs font-semibold uppercase text-text-faint">
              {group.label} ({group.items.length})
            </div>
            <div className="flex flex-col gap-1">
              {group.items.map((item) => (
                <label key={item} className="flex items-center gap-2 text-sm text-text">
                  <input type="checkbox" name="categories" value={item} />
                  {item}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Requesting…" : "Request Backup"}
      </button>
    </form>
  );
}
