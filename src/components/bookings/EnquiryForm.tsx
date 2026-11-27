"use client";

import { useActionState } from "react";

const DEPARTMENTS = [
  "AIR_EXPORT",
  "AIR_IMPORT",
  "LCL_EXPORT",
  "LCL_IMPORT",
  "SEA_EXPORT_FCL",
  "SEA_IMPORT_FCL",
  "TRANSPORTATION",
] as const;

type Option = { value: string; label: string };

export function EnquiryForm({
  action,
  organizations,
  locations,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  organizations: Option[];
  locations: Option[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Department *</label>
        <select name="department" required defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Client *</label>
        <select name="clientOrgId" required defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {organizations.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Port of Receipt</label>
          <select name="porId" defaultValue="">
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Port of Loading</label>
          <select name="polId" defaultValue="">
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Port of Discharge</label>
          <select name="podId" defaultValue="">
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Port of Final Destination</label>
          <select name="pofId" defaultValue="">
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">INCO Term</label>
          <input name="incoTerm" placeholder="e.g. FOB" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Service Type</label>
          <input name="serviceType" placeholder="e.g. Door to Door" />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Carrier</label>
        <select name="carrierOrgId" defaultValue="">
          <option value="">—</option>
          {organizations.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Remarks</label>
        <input name="remarks" />
      </div>

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
