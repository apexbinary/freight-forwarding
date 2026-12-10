"use client";

import { useState } from "react";
import { Modal } from "@/components/common/Modal";

type Values = {
  manifestSent?: boolean;
  atbOn?: string | null;
  icdCarryInDate?: string | null;
  wharfagePaidDate?: string | null;
  customsReleaseDate?: string | null;
  portChargesGeneratedOn?: string | null;
  borderCrossingDate?: string | null;
  bondValidationDate?: string | null;
  chemicalPermitDg?: boolean;
  portClerk?: string | null;
  emptyContainerReturnDate?: string | null;
  truckTrailerNo?: string | null;
  tansadAssessedBy?: string | null;
  assessmentNo?: string | null;
  assessmentDate?: string | null;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-text-dim">{label}</label>
      {children}
    </div>
  );
}

export function BookingCustomsModal({
  action,
  jobLabel,
  initialValues,
}: {
  action: (formData: FormData) => Promise<void>;
  jobLabel: string;
  initialValues?: Values;
}) {
  const [open, setOpen] = useState(false);
  const [manifestSent, setManifestSent] = useState(initialValues?.manifestSent ?? false);
  const [chemicalPermitDg, setChemicalPermitDg] = useState(initialValues?.chemicalPermitDg ?? false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-accent hover:underline">
        Edit
      </button>
      {open && (
        <Modal title={`Customs Checkpoints — ${jobLabel}`} onClose={() => setOpen(false)} maxWidthClassName="max-w-3xl">
          <form action={action} onSubmit={() => setOpen(false)} className="flex flex-col gap-3">
            <input type="hidden" name="manifestSent" value={manifestSent ? "true" : "false"} />
            <input type="hidden" name="chemicalPermitDg" value={chemicalPermitDg ? "true" : "false"} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Field label="ATB On">
                <input name="atbOn" type="date" defaultValue={initialValues?.atbOn ?? ""} />
              </Field>
              <Field label="ICD Carry In Date">
                <input name="icdCarryInDate" type="date" defaultValue={initialValues?.icdCarryInDate ?? ""} />
              </Field>
              <Field label="Wharfage Paid Date">
                <input name="wharfagePaidDate" type="date" defaultValue={initialValues?.wharfagePaidDate ?? ""} />
              </Field>
              <Field label="Customs Release Date">
                <input name="customsReleaseDate" type="date" defaultValue={initialValues?.customsReleaseDate ?? ""} />
              </Field>
              <Field label="Port Charges Generated On">
                <input name="portChargesGeneratedOn" type="date" defaultValue={initialValues?.portChargesGeneratedOn ?? ""} />
              </Field>
              <Field label="Border Crossing Date">
                <input name="borderCrossingDate" type="date" defaultValue={initialValues?.borderCrossingDate ?? ""} />
              </Field>
              <Field label="Bond Validation Date">
                <input name="bondValidationDate" type="date" defaultValue={initialValues?.bondValidationDate ?? ""} />
              </Field>
              <Field label="Empty Container Return Date">
                <input name="emptyContainerReturnDate" type="date" defaultValue={initialValues?.emptyContainerReturnDate ?? ""} />
              </Field>
              <Field label="Assessment Date">
                <input name="assessmentDate" type="date" defaultValue={initialValues?.assessmentDate ?? ""} />
              </Field>
              <Field label="Port Clerk">
                <input name="portClerk" defaultValue={initialValues?.portClerk ?? ""} />
              </Field>
              <Field label="Truck/Trailer">
                <input name="truckTrailerNo" defaultValue={initialValues?.truckTrailerNo ?? ""} />
              </Field>
              <Field label="Tansad Assessed By">
                <input name="tansadAssessedBy" defaultValue={initialValues?.tansadAssessedBy ?? ""} />
              </Field>
              <Field label="Assessment No">
                <input name="assessmentNo" defaultValue={initialValues?.assessmentNo ?? ""} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-text-dim">
                <input type="checkbox" checked={manifestSent} onChange={(e) => setManifestSent(e.target.checked)} /> Manifest Sent
              </label>
              <label className="flex items-center gap-2 text-sm text-text-dim">
                <input type="checkbox" checked={chemicalPermitDg} onChange={(e) => setChemicalPermitDg(e.target.checked)} /> Chemical Permit & DG
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-border-soft pt-3">
              <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                Cancel
              </button>
              <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
                Save
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
