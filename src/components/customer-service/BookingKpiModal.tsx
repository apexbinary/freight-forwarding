"use client";

import { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { KPI_MILESTONES } from "@/lib/customerService/kpiMilestones";

type KpiValues = Partial<Record<string, string | null>> & { otherRemarks?: string | null; remarks?: string | null };

export function BookingKpiModal({
  action,
  shipmentLabel,
  initialValues,
}: {
  action: (formData: FormData) => Promise<void>;
  shipmentLabel: string;
  initialValues?: KpiValues;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-accent hover:underline">
        Edit KPI
      </button>
      {open && (
        <Modal title={`KPI Milestones — ${shipmentLabel}`} onClose={() => setOpen(false)} maxWidthClassName="max-w-4xl">
          <form action={action} onSubmit={() => setOpen(false)} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {KPI_MILESTONES.map((m) => (
                <div key={m.key} className="flex flex-col gap-1">
                  <label className="text-xs text-text-dim">{m.label}</label>
                  <input name={m.key} type="date" defaultValue={initialValues?.[m.key] ?? ""} />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Other Remarks</label>
              <input name="otherRemarks" defaultValue={initialValues?.otherRemarks ?? ""} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Remarks</label>
              <input name="remarks" defaultValue={initialValues?.remarks ?? ""} />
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
