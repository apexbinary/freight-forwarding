"use client";

import { useActionState, useState } from "react";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-text-dim">{label}</label>
      {children}
    </div>
  );
}

export function SailingScheduleModal({
  action,
  vessels,
  carriers,
  locations,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  vessels: Option[];
  carriers: Option[];
  locations: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);
  const [fcl, setFcl] = useState(false);
  const [lcl, setLcl] = useState(false);
  const [coload, setCoload] = useState(false);
  const [publishWeb, setPublishWeb] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
        Create
      </button>
      {open && (
        <Modal title="Sailing Schedule Edit" onClose={() => setOpen(false)} maxWidthClassName="max-w-3xl">
          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="categoryFcl" value={fcl ? "true" : "false"} />
            <input type="hidden" name="categoryLcl" value={lcl ? "true" : "false"} />
            <input type="hidden" name="categoryCoload" value={coload ? "true" : "false"} />
            <input type="hidden" name="isPublishWeb" value={publishWeb ? "true" : "false"} />

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Vessel Info</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Field label="Vessel Name">
                  <select name="vesselId" defaultValue="">
                    <option value="">Select…</option>
                    {vessels.map((v) => (
                      <option key={v.value} value={v.value}>{v.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Voyage No">
                  <input name="voyageNo" />
                </Field>
                <Field label="Carrier">
                  <select name="carrierOrgId" defaultValue="">
                    <option value="">Select…</option>
                    {carriers.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Carrier Ref No">
                  <input name="carrierRefNo" />
                </Field>
                <Field label="Transit Time">
                  <input name="transitTime" defaultValue="Ex 6 (in Days)" />
                </Field>
                <Field label="Status">
                  <select name="status" defaultValue="ACTIVE" required>
                    <option value="ACTIVE">Active</option>
                    <option value="INVALID">Invalid</option>
                    <option value="BLOCK">Block</option>
                  </select>
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-text-dim">
                  <input type="checkbox" checked={fcl} onChange={(e) => setFcl(e.target.checked)} /> FCL
                </label>
                <label className="flex items-center gap-2 text-sm text-text-dim">
                  <input type="checkbox" checked={lcl} onChange={(e) => setLcl(e.target.checked)} /> LCL
                </label>
                <label className="flex items-center gap-2 text-sm text-text-dim">
                  <input type="checkbox" checked={coload} onChange={(e) => setCoload(e.target.checked)} /> COLOAD
                </label>
                <label className="flex items-center gap-2 text-sm text-text-dim">
                  <input type="checkbox" checked={publishWeb} onChange={(e) => setPublishWeb(e.target.checked)} /> Is Publish Web?
                </label>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Origin</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Field label="POL">
                  <select name="polId" defaultValue="">
                    <option value="">Select…</option>
                    {locations.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="POL ETA">
                  <input name="polEta" type="date" />
                </Field>
                <Field label="POL ETD">
                  <input name="polEtd" type="date" />
                </Field>
                <Field label="Cutoff">
                  <input name="cutoff" type="date" />
                </Field>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Destination</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Field label="POD">
                  <select name="podId" defaultValue="">
                    <option value="">Select…</option>
                    {locations.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="POD ETA">
                  <input name="podEta" type="date" />
                </Field>
              </div>
            </div>

            <Field label="Remarks">
              <input name="remarks" />
            </Field>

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
