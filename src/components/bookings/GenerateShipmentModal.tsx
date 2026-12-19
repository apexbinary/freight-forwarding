"use client";

import { useState, useTransition } from "react";
import { Modal } from "@/components/common/Modal";

const BL_STATUS_OPTIONS = [
  "CREATED",
  "DRAFT",
  "ORIGINAL",
  "NON_NEGOTIABLE",
  "EXPRESS",
  "SURRENDERED",
  "SEAWAY_BL",
  "RECEIVED_FOR_SHIPMENT",
  "TELEX",
  "COPY",
];

export function GenerateShipmentModal({
  action,
}: {
  action: (formData: FormData) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function closeModal() {
    setOpen(false);
  }

  function save(formData: FormData) {
    startTransition(async () => {
      await action(formData);
      closeModal();
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
      >
        Generate Shipment
      </button>

      {open && (
        <Modal title="Generate Shipment" onClose={closeModal} maxWidthClassName="max-w-lg">
          <form action={save} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-dim">Shipment Date</label>
                <input name="shipmentDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-dim">BL Status</label>
                <select name="blStatus" defaultValue="CREATED">
                  {BL_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-dim">HBL No</label>
                <input name="hblNo" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-text-dim">HBL Date</label>
                <input name="hblDate" type="date" />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={closeModal} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                Cancel
              </button>
              <button
                type="submit"
                disabled={pending}
                className="rounded-md bg-success px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                {pending ? "Saving…" : "Save & Generate"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
