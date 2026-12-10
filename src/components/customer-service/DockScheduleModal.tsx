"use client";

import { useActionState, useState } from "react";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string };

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

export function DockScheduleModal({
  action,
  branches,
  clients,
  defaultBranchId,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  branches: Option[];
  clients: Option[];
  defaultBranchId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
        Create
      </button>
      {open && (
        <Modal title="Dock Schedule" onClose={() => setOpen(false)} maxWidthClassName="max-w-3xl">
          <form action={formAction} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Branch" required>
              <select name="branchId" required defaultValue={defaultBranchId ?? ""}>
                <option value="" disabled>Select…</option>
                {branches.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Date" required>
              <input name="date" type="date" required />
            </Field>
            <Field label="Schedule Time">
              <input name="scheduleTime" type="time" />
            </Field>
            <Field label="Status">
              <select name="status" defaultValue="ACTIVE">
                <option value="ACTIVE">Active</option>
                <option value="INVALID">Invalid</option>
                <option value="BLOCK">Block</option>
              </select>
            </Field>
            <Field label="Vehicle No">
              <input name="vehicleNo" />
            </Field>
            <Field label="Truck Type">
              <select name="truckType" defaultValue="">
                <option value="">-Select-</option>
                <option value="OPEN_BODY">Open Body</option>
                <option value="CONTAINER_TRAILER">Container Trailer</option>
                <option value="CLOSED_BODY">Closed Body</option>
              </select>
            </Field>
            <Field label="Container No">
              <input name="containerNo" />
            </Field>
            <Field label="Ref.No">
              <input name="refNo" />
            </Field>
            <Field label="Client">
              <select name="clientOrgId" defaultValue="">
                <option value="">Select…</option>
                {clients.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Allocated Dock">
              <input name="allocatedDock" />
            </Field>
            <Field label="Loading / Unloading Type">
              <select name="loadingUnloadingType" defaultValue="">
                <option value="">-Select-</option>
                <option value="LOADING">Loading</option>
                <option value="UNLOADING">Unloading</option>
              </select>
            </Field>

            <div className="col-span-2 sm:col-span-3">
              <Field label="Remarks">
                <input name="remarks" />
              </Field>
            </div>

            {state?.error && <p className="col-span-full text-sm text-danger">{state.error}</p>}

            <div className="col-span-full flex justify-end gap-2 border-t border-border-soft pt-3">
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
