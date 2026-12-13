"use client";

import { useMemo, useState, useTransition } from "react";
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

const STEPS = ["Create Enquiry", "Port Details", "Planned Container / Consignment", "Charge Details", "Summary"];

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
  shipperOrgs,
  consigneeOrgs,
  airlineOrgs,
  carrierOrgs,
  organizationAddresses,
  locations,
  users,
  containerTypes,
  vessels,
  voyages,
  chargeMasters,
  currencies,
}: {
  action: (formData: FormData) => Promise<{ error?: string } | void>;
  branches: Option[];
  clientOrgs: Option[];
  shipperOrgs: Option[];
  consigneeOrgs: Option[];
  airlineOrgs: Option[];
  carrierOrgs: Option[];
  organizationAddresses: Record<string, Option[]>;
  locations: Option[];
  users: Option[];
  containerTypes: Option[];
  vessels: Option[];
  voyages: Option[];
  chargeMasters: Option[];
  currencies: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [charges, setCharges] = useState<ChargeLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isAir = form.department.startsWith("AIR");
  const isSea = form.department.startsWith("SEA");
  const addressOptions = organizationAddresses[form.clientOrgId] ?? [];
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
    if (step === 2 && !form.salesPersonId) {
      setError("Salesperson is required.");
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
    setCharges((c) => [...c, { chargeMasterId: "", currencyId: "", qty: "1", saleRate: "0" }]);
  }

  function updateChargeLine(index: number, patch: Partial<ChargeLine>) {
    setCharges((c) => c.map((line, i) => (i === index ? { ...line, ...patch } : line)));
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
      if (result?.error) {
        setError(result.error);
      }
      // On success the server action redirects, unmounting this component.
    });
  }

  const orgLabel = (id: string) => clientOrgs.find((o) => o.value === id)?.label ?? "—";
  const locLabel = (id: string) => locations.find((l) => l.value === id)?.label ?? "—";
  const userLabel = (id: string) => users.find((u) => u.value === id)?.label ?? "—";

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
              <Field label="Shipper">
                <select value={form.shipperOrgId} onChange={(e) => set("shipperOrgId", e.target.value)}>
                  <option value="">—</option>
                  {shipperOrgs.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Consignee">
                <select value={form.consigneeOrgId} onChange={(e) => set("consigneeOrgId", e.target.value)}>
                  <option value="">—</option>
                  {consigneeOrgs.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>

              <Field label="Address">
                <select value={form.clientAddressId} onChange={(e) => set("clientAddressId", e.target.value)}>
                  <option value="">—</option>
                  {addressOptions.map((o) => (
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

              <Field label="INCO Terms">
                <input value={form.incoTerm} onChange={(e) => set("incoTerm", e.target.value)} placeholder="e.g. FOB" />
              </Field>
              <Field label="Service Type">
                <input value={form.serviceType} onChange={(e) => set("serviceType", e.target.value)} placeholder="e.g. FCL" />
              </Field>
              <Field label="Place Of Receipt">
                <select value={form.porId} onChange={(e) => set("porId", e.target.value)}>
                  <option value="">—</option>
                  {locations.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>

              <Field label="ETD">
                <input type="date" value={form.etd} onChange={(e) => set("etd", e.target.value)} />
              </Field>
              <Field label="ETA">
                <input type="date" value={form.eta} onChange={(e) => set("eta", e.target.value)} />
              </Field>
              <Field label="Place Of Delivery">
                <select value={form.placeOfDeliveryId} onChange={(e) => set("placeOfDeliveryId", e.target.value)}>
                  <option value="">—</option>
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
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Salesperson" required>
                <select value={form.salesPersonId} onChange={(e) => set("salesPersonId", e.target.value)}>
                  <option value="">Select…</option>
                  {users.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Sales Coordinator">
                <select value={form.salesCoordinatorId} onChange={(e) => set("salesCoordinatorId", e.target.value)}>
                  <option value="">—</option>
                  {users.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Price Coordinator">
                <select value={form.pricingCoordinatorId} onChange={(e) => set("pricingCoordinatorId", e.target.value)}>
                  <option value="">—</option>
                  {users.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>

              {isAir ? (
                <>
                  <Field label="Airline">
                    <select value={form.carrierOrgId} onChange={(e) => set("carrierOrgId", e.target.value)}>
                      <option value="">—</option>
                      {airlineOrgs.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Flight No">
                    <input value={form.flightNo} onChange={(e) => set("flightNo", e.target.value)} />
                  </Field>
                  <Field label="Flight Name">
                    <input value={form.flightName} onChange={(e) => set("flightName", e.target.value)} />
                  </Field>
                </>
              ) : isSea ? (
                <>
                  <Field label="Carrier">
                    <select value={form.carrierOrgId} onChange={(e) => set("carrierOrgId", e.target.value)}>
                      <option value="">—</option>
                      {carrierOrgs.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Vessel">
                    <select value={form.vesselId} onChange={(e) => set("vesselId", e.target.value)}>
                      <option value="">—</option>
                      {vessels.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Voyage">
                    <select value={form.voyageId} onChange={(e) => set("voyageId", e.target.value)}>
                      <option value="">—</option>
                      {voyages.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </Field>
                </>
              ) : (
                <Field label="Carrier">
                  <select value={form.carrierOrgId} onChange={(e) => set("carrierOrgId", e.target.value)}>
                    <option value="">—</option>
                    {carrierOrgs.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </Field>
              )}

              <Field label="No. of Pcs">
                <input type="number" value={form.plannedPcs} onChange={(e) => set("plannedPcs", e.target.value)} />
              </Field>
              <Field label="Gross Weight">
                <div className="flex gap-1">
                  <input
                    type="number"
                    step="0.01"
                    value={form.grossWeight}
                    onChange={(e) => set("grossWeight", e.target.value)}
                    className="flex-1"
                  />
                  <input
                    value={form.grossWeightUnit}
                    onChange={(e) => set("grossWeightUnit", e.target.value)}
                    className="w-16"
                    aria-label="Gross Weight unit"
                  />
                </div>
              </Field>
              <Field label="Volume Weight">
                <div className="flex gap-1">
                  <input
                    type="number"
                    step="0.01"
                    value={form.volumeWeight}
                    onChange={(e) => set("volumeWeight", e.target.value)}
                    className="flex-1"
                  />
                  <input
                    value={form.volumeWeightUnit}
                    onChange={(e) => set("volumeWeightUnit", e.target.value)}
                    className="w-16"
                    aria-label="Volume Weight unit"
                  />
                </div>
              </Field>

              <Field label="Volume">
                <input type="number" step="0.001" value={form.volume} onChange={(e) => set("volume", e.target.value)} />
              </Field>
              <Field label="Container Type">
                <select value={form.plannedContainerTypeId} onChange={(e) => set("plannedContainerTypeId", e.target.value)}>
                  <option value="">—</option>
                  {containerTypes.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="No. of Containers">
                <input type="number" value={form.plannedNoOfContainers} onChange={(e) => set("plannedNoOfContainers", e.target.value)} />
              </Field>

              <Field label="Chargeable Unit">
                <input value={form.chargeableUnit} onChange={(e) => set("chargeableUnit", e.target.value)} />
              </Field>
              <Field label="Network Name">
                <input value={form.networkName} onChange={(e) => set("networkName", e.target.value)} />
              </Field>
              <Field label="HS Code">
                <input value={form.hsCode} onChange={(e) => set("hsCode", e.target.value)} />
              </Field>

              <div className="sm:col-span-2 lg:col-span-3">
                <Field label="Commodity Description">
                  <textarea value={form.commodityDescription} onChange={(e) => set("commodityDescription", e.target.value)} rows={2} />
                </Field>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <Field label="Remarks">
                  <textarea value={form.remarks} onChange={(e) => set("remarks", e.target.value)} rows={2} />
                </Field>
              </div>
            </div>
          )}

          {step === 3 && (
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

          {step === 4 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 grid grid-cols-3 gap-2 text-sm">
                <SummaryItem label="Client" value={orgLabel(form.clientOrgId)} />
                <SummaryItem label="Branch" value={form.branchId ? (branches.find((b) => b.value === form.branchId)?.label ?? "—") : "default"} />
                <SummaryItem label="Department" value={departmentLabel} />
              </div>

              <div className="rounded-md border border-border">
                <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Enquiry Info</div>
                <div className="flex flex-col gap-1 p-3 text-sm">
                  <SummaryItem label="Origin" value={locLabel(form.polId)} />
                  <SummaryItem label="Destination" value={locLabel(form.podId)} />
                  <SummaryItem label="Enquiry Date" value={form.enquiryDate} />
                  <SummaryItem label="INCO Terms" value={form.incoTerm || "—"} />
                  <SummaryItem label="ETD / ETA" value={`${form.etd || "—"} / ${form.eta || "—"}`} />
                </div>
              </div>

              <div className="rounded-md border border-border">
                <div className="bg-danger/10 px-3 py-1.5 text-sm font-medium text-danger">Container Details</div>
                <div className="flex flex-col gap-1 p-3 text-sm">
                  <SummaryItem label="Salesperson" value={userLabel(form.salesPersonId)} />
                  <SummaryItem label="No. of Pcs" value={form.plannedPcs || "—"} />
                  <SummaryItem label="Volume" value={form.volume || "—"} />
                  <SummaryItem label="Gross Weight" value={form.grossWeight ? `${form.grossWeight} ${form.grossWeightUnit}` : "—"} />
                  <SummaryItem label="HS Code" value={form.hsCode || "—"} />
                  <SummaryItem label="Description" value={form.commodityDescription || "—"} />
                </div>
              </div>

              <div className="sm:col-span-2 rounded-md border border-border">
                <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">Charges</div>
                <div className="p-3 text-sm">
                  {charges.length === 0 ? (
                    <span className="text-text-faint">No charges added.</span>
                  ) : (
                    charges.map((c, i) => (
                      <div key={i} className="text-text-dim">
                        {chargeMasters.find((cm) => cm.value === c.chargeMasterId)?.label ?? "—"} — {c.qty} ×{" "}
                        {c.saleRate} {currencies.find((cu) => cu.value === c.currencyId)?.label ?? ""}
                      </div>
                    ))
                  )}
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
              {step > 0 && step < 4 && (
                <button onClick={next} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
                  Next
                </button>
              )}
              {step === 4 && (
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
