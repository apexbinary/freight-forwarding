"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/common/Modal";

type Option = { value: string; label: string };

const DEPARTMENTS: { value: string; label: string }[] = [
  { value: "AIR_EXPORT", label: "AIR EXPORT" },
  { value: "AIR_IMPORT", label: "AIR IMPORT" },
  { value: "LCL_EXPORT", label: "LCL EXPORT" },
  { value: "LCL_IMPORT", label: "LCL IMPORT" },
  { value: "SEA_EXPORT_FCL", label: "SEA EXPORT FULL CONTAINER LOAD" },
  { value: "SEA_IMPORT_FCL", label: "SEA IMPORT FULL CONTAINER LOAD" },
  { value: "TRANSPORTATION", label: "TRANSPORTATION" },
];

const STEPS = ["Create Enquiry", "Port Details", "Charge Details", "Summary"];

type ChargeLine = { chargeMasterId: string; currencyId: string; qty: string; saleRate: string };

type FormState = {
  department: string;
  branchId: string;
  enquiryDate: string;
  clientOrgId: string;
  clientAddressId: string;
  shipperOrgId: string;
  consigneeOrgId: string;
  polId: string;
  podId: string;
  porId: string;
  placeOfDeliveryId: string;
  incoTerm: string;
  serviceType: string;
  carrierOrgId: string;
  vesselId: string;
  voyageId: string;
  flightNo: string;
  flightName: string;
  etd: string;
  eta: string;
  internalRemarks: string;

  salesPersonId: string;
  salesCoordinatorId: string;
  pricingCoordinatorId: string;
  plannedContainerTypeId: string;
  networkName: string;
  plannedPcs: string;
  grossWeight: string;
  grossWeightUnit: string;
  volumeWeight: string;
  volumeWeightUnit: string;
  volume: string;
  chargeableUnit: string;
  plannedNoOfContainers: string;
  hsCode: string;
  commodityDescription: string;
  remarks: string;
};

const EMPTY: FormState = {
  department: "",
  branchId: "",
  enquiryDate: new Date().toISOString().slice(0, 10),
  clientOrgId: "",
  clientAddressId: "",
  shipperOrgId: "",
  consigneeOrgId: "",
  polId: "",
  podId: "",
  porId: "",
  placeOfDeliveryId: "",
  incoTerm: "",
  serviceType: "",
  carrierOrgId: "",
  vesselId: "",
  voyageId: "",
  flightNo: "",
  flightName: "",
  etd: "",
  eta: "",
  internalRemarks: "",
  salesPersonId: "",
  salesCoordinatorId: "",
  pricingCoordinatorId: "",
  plannedContainerTypeId: "",
  networkName: "",
  plannedPcs: "",
  grossWeight: "",
  grossWeightUnit: "KGS",
  volumeWeight: "",
  volumeWeightUnit: "CBM",
  volume: "",
  chargeableUnit: "",
  plannedNoOfContainers: "",
  hsCode: "",
  commodityDescription: "",
  remarks: "",
};

export function EnquiryWizardModal({
  action,
  branches,
  clientOrgs,
  locations,
  chargeMasters,
  currencies,
}: {
  action: (formData: FormData) => Promise<{ error: string } | { id: string }>;
  branches: Option[];
  clientOrgs: Option[];
  locations: Option[];
  chargeMasters: Option[];
  currencies: Option[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [charges, setCharges] = useState<ChargeLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const departmentLabel = DEPARTMENTS.find((d) => d.value === form.department)?.label ?? "";

  function set<K extends keyof FormState>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function closeModal() {
    setOpen(false);
    setStep(0);
    setForm(EMPTY);
    setCharges([]);
    setError(null);
  }

  function next() {
    if (step === 1 && (!form.clientOrgId || !form.polId || !form.podId)) {
      setError("Client, Origin and Destination are required.");
      return;
    }
    setError(null);
    setStep((s) => s + 1);
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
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

  function finish() {
    const fd = new FormData();
    for (const [key, value] of Object.entries(form)) {
      if (value) fd.set(key, value);
    }
    fd.set("charges", JSON.stringify(charges.filter((c) => c.chargeMasterId && c.currencyId)));

    startTransition(async () => {
      const result = await action(fd);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      closeModal();
      router.push(`/bookings/${result.id}`);
    });
  }

  const orgLabel = (id: string) => clientOrgs.find((o) => o.value === id)?.label ?? "—";
  const locLabel = (id: string) => locations.find((l) => l.value === id)?.label ?? "—";

  const totalsByCurrency = new Map<string, number>();
  for (const c of charges) {
    if (!c.chargeMasterId || !c.currencyId) continue;
    const label = currencies.find((cu) => cu.value === c.currencyId)?.label ?? "—";
    const amount = Number(c.qty || 0) * Number(c.saleRate || 0);
    totalsByCurrency.set(label, (totalsByCurrency.get(label) ?? 0) + amount);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
      >
        Create
      </button>

      {open && (
        <Modal title="Create Enquiry" onClose={closeModal} maxWidthClassName="max-w-5xl">
          <div className="mb-4 flex flex-wrap items-center gap-1 text-xs text-text-dim">
            {STEPS.map((s, i) => (
              <span key={s} className={`rounded-full px-2 py-1 ${i === step ? "bg-accent text-white" : i < step ? "bg-bg-2 text-text" : ""}`}>
                {i + 1}. {s}
              </span>
            ))}
          </div>

          {step === 0 && (
            <div>
              <p className="mb-3 text-sm text-text-dim">What type of Enquiry would you like to create?</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DEPARTMENTS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => {
                      set("department", d.value);
                      setStep(1);
                    }}
                    className={`rounded-md border px-3 py-4 text-center text-sm font-medium hover:border-accent hover:text-accent ${
                      form.department === d.value ? "border-accent text-accent" : "border-border text-text"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Branch">
                <select value={form.branchId} onChange={(e) => set("branchId", e.target.value)}>
                  <option value="">— default —</option>
                  {branches.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Department">
                <input value={departmentLabel} disabled />
              </Field>
              <Field label="Enquiry Date">
                <input type="date" value={form.enquiryDate} onChange={(e) => set("enquiryDate", e.target.value)} />
              </Field>

              <Field label="Client" required>
                <select value={form.clientOrgId} onChange={(e) => set("clientOrgId", e.target.value)}>
                  <option value="">Select…</option>
                  {clientOrgs.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Origin" required>
                <select value={form.polId} onChange={(e) => set("polId", e.target.value)}>
                  <option value="">Select…</option>
                  {locations.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Destination" required>
                <select value={form.podId} onChange={(e) => set("podId", e.target.value)}>
                  <option value="">Select…</option>
                  {locations.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>

              <div className="sm:col-span-2 lg:col-span-3">
                <Field label="Internal Remarks">
                  <textarea value={form.internalRemarks} onChange={(e) => set("internalRemarks", e.target.value)} rows={2} />
                </Field>
              </div>
              <p className="sm:col-span-2 lg:col-span-3 text-xs text-text-faint">
                Shipper, Consignee, Address, INCO Terms, Service Type, Place of Receipt/Delivery, ETD/ETA, Salesperson,
                Carrier/Vessel/Voyage and planned container/consignment details can be filled in after creation via Edit.
              </p>
            </div>
          )}

          {step === 2 && (
            <div>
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
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 grid grid-cols-3 gap-2 text-sm">
                <div className="flex flex-col gap-0.5">
                  <span className="text-text-faint">Client</span>
                  <span className="text-text">{orgLabel(form.clientOrgId)}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-text-faint">Branch</span>
                  <span className="text-text">
                    {form.branchId ? (branches.find((b) => b.value === form.branchId)?.label ?? "—") : "default"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-text-faint">Department</span>
                  <span className="text-text">{departmentLabel}</span>
                </div>
              </div>

              <div className="sm:col-span-2 rounded-md border border-border">
                <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Enquiry Info</div>
                <div className="flex flex-col gap-1 p-3 text-sm">
                  <SummaryItem label="Origin" value={locLabel(form.polId)} />
                  <SummaryItem label="Destination" value={locLabel(form.podId)} />
                  <SummaryItem label="Enquiry Date" value={form.enquiryDate} />
                  <SummaryItem label="Internal Remarks" value={form.internalRemarks || "—"} />
                </div>
              </div>

              <div className="sm:col-span-2 rounded-md border border-border">
                <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">Charges</div>
                <div className="p-3 text-sm">
                  <table className="w-full text-left text-sm">
                    <thead className="text-text-faint">
                      <tr>
                        <th className="px-2 py-1">Charge</th>
                        <th className="px-2 py-1">Ccy</th>
                        <th className="px-2 py-1">Qty</th>
                        <th className="px-2 py-1">Rate</th>
                        <th className="px-2 py-1">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {charges.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-2 py-4 text-text-faint">
                            No charges added.
                          </td>
                        </tr>
                      )}
                      {charges.map((c, i) => (
                        <tr key={i} className="border-t border-border-soft text-text-dim">
                          <td className="px-2 py-1">{chargeMasters.find((cm) => cm.value === c.chargeMasterId)?.label ?? "—"}</td>
                          <td className="px-2 py-1">{currencies.find((cu) => cu.value === c.currencyId)?.label ?? "—"}</td>
                          <td className="px-2 py-1">{c.qty}</td>
                          <td className="px-2 py-1">{c.saleRate}</td>
                          <td className="px-2 py-1">{(Number(c.qty || 0) * Number(c.saleRate || 0)).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                    {totalsByCurrency.size > 0 && (
                      <tfoot>
                        {Array.from(totalsByCurrency.entries()).map(([currencyLabel, total]) => (
                          <tr key={currencyLabel} className="border-t border-border font-medium text-text">
                            <td className="px-2 py-1" colSpan={4}>
                              Total ({currencyLabel})
                            </td>
                            <td className="px-2 py-1">{total.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          )}

          {error && <p className="mt-3 text-sm text-danger">{error}</p>}

          <div className="mt-6 flex justify-between">
            <div>
              {step > 0 && (
                <button onClick={back} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                  Previous
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={closeModal} className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
                Cancel
              </button>
              {step > 0 && step < 3 && (
                <button onClick={next} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
                  Next
                </button>
              )}
              {step === 3 && (
                <button
                  onClick={finish}
                  disabled={pending}
                  className="rounded-md bg-success px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                >
                  {pending ? "Creating…" : "Finish"}
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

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

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-text-faint">{label}</span>
      <span className="text-text">{value}</span>
    </div>
  );
}
