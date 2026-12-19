"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ORG_CATEGORIES, ORG_PRIMARY_TYPES, ORG_TAX_RECIPIENT_TYPES, ORG_TAXPAYER_TYPES } from "@/lib/masters/orgCategories";

type Option = { value: string; label: string };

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

  branchId?: string | null;
  organizationGroupId?: string | null;
  portId?: string | null;
  logoUrl?: string | null;
  vendorCode?: string | null;
  nameLocal?: string | null;
  airlineNumber?: string | null;
  trackingLink?: string | null;
  blacklistedDate?: string | null;
  blacklistedReason?: string | null;
  isSpecialZone?: boolean;
  isTaxExempted?: boolean;
  taxRecipientType?: string | null;
  taxpayerType?: string | null;
  isKycRequired?: boolean;
  kycCompletedDate?: string | null;
  kycValidUpto?: string | null;
  remarks?: string | null;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-text-dim">{label}</label>
      {children}
    </div>
  );
}

export function OrganizationForm({
  action,
  initialValues,
  editingCode,
  branches = [],
  organizationGroups = [],
  ports = [],
  onSuccess,
}: {
  action: (
    prevState: { error?: string; path?: string } | undefined,
    formData: FormData
  ) => Promise<{ error?: string; path?: string } | undefined>;
  initialValues?: Values;
  editingCode?: boolean;
  branches?: Option[];
  organizationGroups?: Option[];
  onSuccess?: () => void;
  ports?: Option[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);
  const v = initialValues ?? {};
  const selectedCategories = new Set(v.categories ?? []);

  useEffect(() => {
    if (state && !state.error) {
      if (state.path) router.push(state.path);
      onSuccess?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const gridCls = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className={gridCls}>
        <Field label="Code *">
          <input name="code" defaultValue={v.code} required disabled={editingCode} />
        </Field>
        <Field label="Name *">
          <input name="name" defaultValue={v.name} required />
        </Field>
        <Field label="Primary Type">
          <select name="primaryType" defaultValue={v.primaryType ?? ""}>
            <option value="">Select…</option>
            {ORG_PRIMARY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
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
        <Field label="Port Name">
          <select name="portId" defaultValue={v.portId ?? ""}>
            <option value="">Select…</option>
            {ports.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Vendor Code">
          <input name="vendorCode" defaultValue={v.vendorCode ?? ""} placeholder="For Ex: ABC" />
        </Field>
        <Field label="Website">
          <input name="website" defaultValue={v.website ?? ""} placeholder="ex : http://www.fresagold.com" />
        </Field>
        <Field label="GSTIN">
          <input name="gstin" defaultValue={v.gstin ?? ""} />
        </Field>
        <Field label="Phone">
          <input name="phone" defaultValue={v.phone ?? ""} />
        </Field>
        <Field label="Email">
          <input type="email" name="email" defaultValue={v.email ?? ""} />
        </Field>
        <Field label="Organization Name in Local Language">
          <input name="nameLocal" defaultValue={v.nameLocal ?? ""} />
        </Field>
        <Field label="Group">
          <select name="organizationGroupId" defaultValue={v.organizationGroupId ?? ""}>
            <option value="">Select…</option>
            {organizationGroups.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Logo URL">
          <input name="logoUrl" defaultValue={v.logoUrl ?? ""} />
        </Field>
        <Field label="Airline Number">
          <input name="airlineNumber" defaultValue={v.airlineNumber ?? ""} />
        </Field>
        <Field label="Tracking Link">
          <input name="trackingLink" defaultValue={v.trackingLink ?? ""} />
        </Field>

        {v.status !== undefined && (
          <Field label="Status">
            <select name="status" defaultValue={v.status}>
              <option value="ACTIVE">Active</option>
              <option value="INVALID">Invalid</option>
              <option value="BLOCK">Block</option>
            </select>
          </Field>
        )}
      </div>

      <div className={gridCls}>
        <Field label="Blacklisted Date">
          <input type="date" name="blacklistedDate" defaultValue={v.blacklistedDate ?? ""} />
        </Field>
        <Field label="Blacklisted Reason">
          <input name="blacklistedReason" defaultValue={v.blacklistedReason ?? ""} />
        </Field>
        <Field label="Tax Recipent Type">
          <select name="taxRecipientType" defaultValue={v.taxRecipientType ?? ""}>
            <option value="">-Select-</option>
            {ORG_TAX_RECIPIENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Taxpayer Type">
          <select name="taxpayerType" defaultValue={v.taxpayerType ?? ""}>
            <option value="">-Select-</option>
            {ORG_TAXPAYER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="KYC Completed Date">
          <input type="date" name="kycCompletedDate" defaultValue={v.kycCompletedDate ?? ""} />
        </Field>
        <Field label="KYC Valid Upto">
          <input type="date" name="kycValidUpto" defaultValue={v.kycValidUpto ?? ""} />
        </Field>
        <div className="flex items-end gap-2 pb-1.5">
          <input type="checkbox" id="isSpecialZone" name="isSpecialZone" defaultChecked={v.isSpecialZone} className="h-4 w-4" />
          <label htmlFor="isSpecialZone" className="text-sm text-text">
            Special Zone?
          </label>
        </div>
        <div className="flex items-end gap-2 pb-1.5">
          <input type="checkbox" id="isTaxExempted" name="isTaxExempted" defaultChecked={v.isTaxExempted} className="h-4 w-4" />
          <label htmlFor="isTaxExempted" className="text-sm text-text">
            Is Tax Excempted?
          </label>
        </div>
        <div className="flex items-end gap-2 pb-1.5">
          <input type="checkbox" id="isKycRequired" name="isKycRequired" defaultChecked={v.isKycRequired} className="h-4 w-4" />
          <label htmlFor="isKycRequired" className="text-sm text-text">
            Is KYC Required?
          </label>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <Field label="Remarks">
            <input name="remarks" defaultValue={v.remarks ?? ""} />
          </Field>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-text-dim">Category List</label>
        <div className="flex flex-wrap gap-3">
          {ORG_CATEGORIES.map((c) => (
            <label key={c} className="flex items-center gap-1.5 text-sm text-text">
              <input
                type="checkbox"
                name={`category_${c}`}
                defaultChecked={selectedCategories.has(c)}
                className="h-4 w-4"
              />
              {c.replaceAll("_", " ")}
            </label>
          ))}
        </div>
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
