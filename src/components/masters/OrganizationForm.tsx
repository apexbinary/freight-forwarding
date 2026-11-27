"use client";

import { useActionState } from "react";

const CATEGORIES = ["CLIENT", "VENDOR", "AGENT", "CARRIER", "BANK", "OTHER"] as const;

type Values = {
  code?: string;
  name?: string;
  primaryType?: string | null;
  website?: string | null;
  phone?: string | null;
  email?: string | null;
  gstin?: string | null;
  status?: string;
  categories?: string[];
};

export function OrganizationForm({
  action,
  initialValues,
  editingCode,
}: {
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  initialValues?: Values;
  editingCode?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const selectedCategories = new Set(initialValues?.categories ?? []);

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Code *</label>
        <input name="code" defaultValue={initialValues?.code} required disabled={editingCode} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Name *</label>
        <input name="name" defaultValue={initialValues?.name} required />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Primary Type</label>
        <input name="primaryType" defaultValue={initialValues?.primaryType ?? ""} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Phone</label>
          <input name="phone" defaultValue={initialValues?.phone ?? ""} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Email</label>
          <input name="email" type="email" defaultValue={initialValues?.email ?? ""} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Website</label>
          <input name="website" defaultValue={initialValues?.website ?? ""} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">GSTIN</label>
          <input name="gstin" defaultValue={initialValues?.gstin ?? ""} />
        </div>
      </div>

      {initialValues?.status !== undefined && (
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Status</label>
          <select name="status" defaultValue={initialValues.status}>
            <option value="ACTIVE">Active</option>
            <option value="INVALID">Invalid</option>
            <option value="BLOCK">Block</option>
          </select>
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs text-text-dim">Categories</label>
        <div className="flex flex-wrap gap-3">
          {CATEGORIES.map((c) => (
            <label key={c} className="flex items-center gap-1.5 text-sm text-text">
              <input
                type="checkbox"
                name={`category_${c}`}
                defaultChecked={selectedCategories.has(c)}
                className="h-4 w-4"
              />
              {c}
            </label>
          ))}
        </div>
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
