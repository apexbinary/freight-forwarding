"use client";

import { useActionState, useState } from "react";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string };

export function ChargeTemplateModal({
  mode,
  action,
  triggerLabel,
  triggerClassName,
  branches,
  clients,
  initialValues,
}: {
  mode: "create" | "edit";
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  triggerLabel: string;
  triggerClassName: string;
  branches: Option[];
  clients: Option[];
  initialValues?: { name?: string; branchId?: string | null; clientOrgId?: string | null; status?: string };
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);
  const v = initialValues ?? {};

  return (
    <>
      <button onClick={() => setOpen(true)} className={triggerClassName}>
        {triggerLabel}
      </button>
      {open && (
        <Modal title={mode === "create" ? "Create Charge Template" : "Edit Charge Template"} onClose={() => setOpen(false)}>
          <form action={formAction} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Template Name *</label>
              <input name="name" defaultValue={v.name} required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Branch</label>
              <select name="branchId" defaultValue={v.branchId ?? ""}>
                <option value="">—</option>
                {branches.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Client</label>
              <select name="clientOrgId" defaultValue={v.clientOrgId ?? ""}>
                <option value="">—</option>
                {clients.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            {mode === "edit" && (
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-dim">Status</label>
                <select name="status" defaultValue={v.status ?? "ACTIVE"}>
                  <option value="ACTIVE">Active</option>
                  <option value="INVALID">Invalid</option>
                  <option value="BLOCK">Block</option>
                </select>
              </div>
            )}

            {state?.error && <p className="text-sm text-danger">{state.error}</p>}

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
