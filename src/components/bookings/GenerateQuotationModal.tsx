"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string };

type ChargeLine = { id?: string; chargeMasterId: string; currencyId: string; qty: string; saleRate: string };

export function GenerateQuotationModal({
  action,
  initialCharges,
  chargeMasters,
  currencies,
}: {
  action: (formData: FormData) => Promise<{ error: string } | { id: string }>;
  initialCharges: ChargeLine[];
  chargeMasters: Option[];
  currencies: Option[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [charges, setCharges] = useState<ChargeLine[]>(initialCharges);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function openModal() {
    setCharges(initialCharges);
    setError(null);
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    setError(null);
  }

  function addChargeLine() {
    setCharges((c) => [...c, { chargeMasterId: "", currencyId: c[0]?.currencyId ?? "", qty: "1", saleRate: "0" }]);
  }

  function updateChargeLine(index: number, patch: Partial<ChargeLine>) {
    setCharges((c) => {
      const updated = c.map((line, i) => (i === index ? { ...line, ...patch } : line));
      if (index === 0 && patch.currencyId !== undefined) {
        return updated.map((line, i) => (i === 0 ? line : { ...line, currencyId: patch.currencyId! }));
      }
      return updated;
    });
  }

  function removeChargeLine(index: number) {
    setCharges((c) => c.filter((_, i) => i !== index));
  }

  function save() {
    const valid = charges.filter((c) => c.chargeMasterId && c.currencyId);
    if (valid.length === 0) {
      setError("Add at least one charge.");
      return;
    }
    const fd = new FormData();
    fd.set("charges", JSON.stringify(valid));

    startTransition(async () => {
      const result = await action(fd);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      closeModal();
      router.push(`/quotations/list/${result.id}`);
    });
  }

  return (
    <>
      <button
        onClick={openModal}
        className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
      >
        Generate Quotation
      </button>

      {open && (
        <Modal title="Charge Details" onClose={closeModal} maxWidthClassName="max-w-3xl">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium text-text">Charges</h3>
            <button onClick={addChargeLine} className="text-sm text-accent hover:underline">
              + Add charge
            </button>
          </div>
          {charges.length === 0 && <p className="text-sm text-text-faint">No charges added.</p>}
          <div className="flex flex-col gap-2">
            {charges.map((line, i) => (
              <div key={i} className="flex items-end gap-2">
                <div className="flex-1">
                  <Field label="Charge">
                    <select value={line.chargeMasterId} onChange={(e) => updateChargeLine(i, { chargeMasterId: e.target.value })}>
                      <option value="">Select…</option>
                      {chargeMasters.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="w-28">
                  <Field label="Currency">
                    <select value={line.currencyId} onChange={(e) => updateChargeLine(i, { currencyId: e.target.value })}>
                      <option value="">—</option>
                      {currencies.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="w-20">
                  <Field label="Qty">
                    <input type="number" value={line.qty} onChange={(e) => updateChargeLine(i, { qty: e.target.value })} />
                  </Field>
                </div>
                <div className="w-28">
                  <Field label="Amount">
                    <input type="number" step="0.01" value={line.saleRate} onChange={(e) => updateChargeLine(i, { saleRate: e.target.value })} />
                  </Field>
                </div>
                <button onClick={() => removeChargeLine(i)} className="mb-1 text-sm text-danger hover:underline">
                  Remove
                </button>
              </div>
            ))}
          </div>

          {error && <p className="mt-3 text-sm text-danger">{error}</p>}

          <div className="mt-6 flex justify-end gap-2">
            <button onClick={closeModal} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
              Cancel
            </button>
            <button
              onClick={save}
              disabled={pending}
              className="rounded-md bg-success px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {pending ? "Saving…" : "Save & Generate"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-text-dim">{label}</label>
      {children}
    </div>
  );
}
