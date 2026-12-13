import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { TabStrip } from "@/components/detail/TabStrip";
import { RecordSidebar } from "@/components/RecordSidebar";
import {
  updateBookingHeader,
  generateQuotation,
  generateShipment,
  generateJob,
  addBookingParty,
  addBookingContainer,
  addBookingCharge,
  attachShipment,
  detachShipment,
  generateProrate,
  generateEdi,
} from "@/app/(app)/bookings/actions";
import { updateOperationalStatus } from "@/app/(app)/operations/actions";
import { applyChargeTemplateToBooking } from "@/app/(app)/documentation/actions";
import { OPERATIONAL_STATUS_OPTIONS } from "@/lib/operations/operationalStatus";

export async function BookingDetailContent({ id, showBackLink = true }: { id: string; showBackLink?: boolean }) {
  const session = await getSession();
  if (!session) notFound();

  const booking = await prisma.booking.findFirst({
    where: { id, companyId: session.companyId },
    include: {
      clientOrg: true,
      carrierOrg: true,
      por: true,
      pol: true,
      pod: true,
      pof: true,
      vessel: true,
      voyage: true,
      parties: { include: { org: true } },
      containers: { include: { containerType: true, commodity: true } },
      charges: { include: { chargeMaster: true, currency: true } },
      quotations: true,
      parentBooking: true,
      childShipments: { include: { clientOrg: true } },
      ediExports: { include: { ediFormat: true, generatedBy: true }, orderBy: { generatedAt: "desc" } },
    },
  });
  if (!booking) notFound();

  const [organizations, locations, vessels, voyages, containerTypes, commodities, chargeMasters, currencies, eligibleShipments, ediFormats, chargeTemplates] =
    await Promise.all([
      prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
      prisma.location.findMany({ orderBy: { code: "asc" } }),
      prisma.vessel.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
      prisma.voyage.findMany({ include: { vessel: true }, orderBy: { voyageNo: "asc" } }),
      prisma.containerType.findMany({ orderBy: { isoCode: "asc" } }),
      prisma.commodity.findMany({ where: { companyId: session.companyId }, orderBy: { description: "asc" } }),
      prisma.chargeMaster.findMany({ where: { companyId: session.companyId }, orderBy: { code: "asc" } }),
      prisma.currency.findMany({ orderBy: { code: "asc" } }),
      booking.jobNo
        ? prisma.booking.findMany({
            where: {
              companyId: session.companyId,
              shipmentNo: { not: null },
              parentBookingId: null,
              id: { not: booking.id },
            },
            include: { clientOrg: true },
          })
        : Promise.resolve([]),
      prisma.ediFormat.findMany({ where: { companyId: session.companyId, status: "ACTIVE" }, orderBy: { code: "asc" } }),
      prisma.chargeTemplate.findMany({ where: { companyId: session.companyId, status: "ACTIVE" }, orderBy: { name: "asc" } }),
    ]);

  const boundUpdateHeader = updateBookingHeader.bind(null, booking.id);
  const boundGenerateQuotation = generateQuotation.bind(null, booking.id);
  const boundGenerateShipment = generateShipment.bind(null, booking.id);
  const boundGenerateJob = generateJob.bind(null, booking.id);
  const boundAddParty = addBookingParty.bind(null, booking.id);
  const boundAddContainer = addBookingContainer.bind(null, booking.id);
  const boundAddCharge = addBookingCharge.bind(null, booking.id);
  const boundUpdateOperationalStatus = updateOperationalStatus.bind(null, booking.id);
  const boundAttachShipment = attachShipment.bind(null, booking.id);
  const boundDetachShipment = detachShipment.bind(null, booking.id);
  const boundGenerateProrate = generateProrate.bind(null, booking.id);
  const boundGenerateEdi = generateEdi.bind(null, booking.id);
  const boundApplyChargeTemplate = applyChargeTemplateToBooking.bind(null, booking.id);

  const title = booking.jobNo ?? booking.shipmentNo ?? booking.enquiryNo;
  const fmt = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

  const generalTab = (
    <form action={boundUpdateHeader} className="grid max-w-2xl grid-cols-2 gap-3">
      <div className="col-span-2 flex flex-col gap-1">
        <label className="text-xs text-text-dim">Client</label>
        <select name="clientOrgId" defaultValue={booking.clientOrgId}>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} ({o.code})
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Port of Receipt</label>
        <select name="porId" defaultValue={booking.porId ?? ""}>
          <option value="">—</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.code} — {l.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Port of Loading</label>
        <select name="polId" defaultValue={booking.polId ?? ""}>
          <option value="">—</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.code} — {l.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Port of Discharge</label>
        <select name="podId" defaultValue={booking.podId ?? ""}>
          <option value="">—</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.code} — {l.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Port of Final Destination</label>
        <select name="pofId" defaultValue={booking.pofId ?? ""}>
          <option value="">—</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.code} — {l.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">INCO Term</label>
        <input name="incoTerm" defaultValue={booking.incoTerm ?? ""} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Service Type</label>
        <input name="serviceType" defaultValue={booking.serviceType ?? ""} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Carrier</label>
        <select name="carrierOrgId" defaultValue={booking.carrierOrgId ?? ""}>
          <option value="">—</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Vessel</label>
        <select name="vesselId" defaultValue={booking.vesselId ?? ""}>
          <option value="">—</option>
          {vessels.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Voyage</label>
        <select name="voyageId" defaultValue={booking.voyageId ?? ""}>
          <option value="">—</option>
          {voyages.map((v) => (
            <option key={v.id} value={v.id}>
              {v.vessel.name} / {v.voyageNo}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">ETD</label>
        <input name="etd" type="date" defaultValue={fmt(booking.etd)} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">ETA</label>
        <input name="eta" type="date" defaultValue={fmt(booking.eta)} />
      </div>
      <div className="col-span-2 flex flex-col gap-1">
        <label className="text-xs text-text-dim">Remarks</label>
        <input name="remarks" defaultValue={booking.remarks ?? ""} />
      </div>
      <button
        type="submit"
        className="col-span-2 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90"
      >
        Save
      </button>
    </form>
  );

  const partiesTab = (
    <div>
      <form action={boundAddParty} className="mb-4 flex max-w-xl gap-2">
        <select name="type" required defaultValue="">
          <option value="" disabled>
            Type…
          </option>
          {["CLIENT", "SHIPPER", "CONSIGNEE", "NOTIFY1", "NOTIFY2", "AGENT", "CHA", "TRANSPORTER", "CARRIER", "OTHER"].map(
            (t) => (
              <option key={t} value={t}>
                {t}
              </option>
            )
          )}
        </select>
        <select name="orgId" required defaultValue="" className="flex-1">
          <option value="" disabled>
            Organization…
          </option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add
        </button>
      </form>
      <ul className="space-y-1 text-sm">
        {booking.parties.length === 0 && <li className="text-text-faint">No parties yet.</li>}
        {booking.parties.map((p) => (
          <li key={p.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{p.type}]</span> {p.org.name}
          </li>
        ))}
      </ul>
    </div>
  );

  const containersTab = (
    <div>
      <form action={boundUpdateOperationalStatus} className="mb-4 flex items-end gap-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Operational Status</label>
          <select name="operationalStatus" defaultValue={booking.operationalStatus ?? ""}>
            <option value="" disabled>
              Select…
            </option>
            {OPERATIONAL_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2">
          Update
        </button>
      </form>

      <form action={boundAddContainer} className="mb-4 grid max-w-2xl grid-cols-3 gap-2">
        <select name="containerTypeId" defaultValue="">
          <option value="">Type…</option>
          {containerTypes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.isoCode}
            </option>
          ))}
        </select>
        <input name="containerNo" placeholder="Container No." />
        <input name="sealNo" placeholder="Seal No." />
        <input name="pcs" type="number" placeholder="Pcs" />
        <input name="grossWeight" type="number" step="0.01" placeholder="Gross Weight" />
        <input name="volume" type="number" step="0.001" placeholder="Volume" />
        <select name="commodityId" defaultValue="" className="col-span-2">
          <option value="">Commodity…</option>
          {commodities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.description}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-text">
          <input type="checkbox" name="isActual" className="h-4 w-4" /> Actual
        </label>
        <button type="submit" className="col-span-3 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Container
        </button>
      </form>
      <ul className="space-y-1 text-sm">
        {booking.containers.length === 0 && <li className="text-text-faint">No containers yet.</li>}
        {booking.containers.map((c) => (
          <li key={c.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{c.isActual ? "Actual" : "Planned"}]</span>{" "}
            {c.containerType?.isoCode ?? "—"} {c.containerNo ?? ""} · {c.pcs ?? 0} pcs ·{" "}
            {c.grossWeight?.toString() ?? "0"} kg · {c.commodity?.description ?? "—"}{" "}
            <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
              Log Activity
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const chargesTab = (
    <div>
      <form action={boundAddCharge} className="mb-4 flex max-w-2xl flex-wrap gap-2">
        <select name="chargeMasterId" required defaultValue="">
          <option value="" disabled>
            Charge…
          </option>
          {chargeMasters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="currencyId" required defaultValue="">
          <option value="" disabled>
            Currency…
          </option>
          {currencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </select>
        <input name="qty" type="number" step="0.01" placeholder="Qty" defaultValue="1" className="w-20" />
        <input name="saleRate" type="number" step="0.01" placeholder="Sale Rate" className="w-28" />
        <input name="costRate" type="number" step="0.01" placeholder="Cost Rate" className="w-28" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Charge
        </button>
      </form>

      {chargeTemplates.length > 0 && (
        <form action={boundApplyChargeTemplate} className="mb-4 flex max-w-xl gap-2">
          <select name="chargeTemplateId" required defaultValue="">
            <option value="" disabled>
              Apply charge template…
            </option>
            {chargeTemplates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2">
            Apply Template
          </button>
        </form>
      )}

      <div className="mb-3 flex gap-3 text-sm">
        <Link href={`/accounts/vouchers/sales-invoice?bookingId=${booking.id}`} className="text-accent hover:underline">
          Create Sales Invoice
        </Link>
        <Link href={`/accounts/vouchers/purchase-invoice?bookingId=${booking.id}`} className="text-accent hover:underline">
          Create Purchase Invoice
        </Link>
        {booking.jobNo && booking.childShipments.length > 0 && (
          <form action={boundGenerateProrate}>
            <button type="submit" className="text-accent hover:underline">
              Generate Prorate
            </button>
          </form>
        )}
      </div>

      <table className="w-full max-w-2xl text-left text-sm">
        <thead className="text-text-faint">
          <tr>
            <th className="px-2 py-1">Charge</th>
            <th className="px-2 py-1">Ccy</th>
            <th className="px-2 py-1">Qty</th>
            <th className="px-2 py-1">Sale</th>
            <th className="px-2 py-1">Cost</th>
            <th className="px-2 py-1">GP</th>
            <th className="px-2 py-1">Invoiced</th>
            <th className="px-2 py-1">Prorated</th>
          </tr>
        </thead>
        <tbody>
          {booking.charges.length === 0 && (
            <tr>
              <td colSpan={8} className="px-2 py-4 text-text-faint">
                No charges yet.
              </td>
            </tr>
          )}
          {booking.charges.map((c) => {
            const sale = Number(c.qty) * Number(c.saleRate);
            const cost = Number(c.qty) * Number(c.costRate);
            return (
              <tr key={c.id} className="border-t border-border-soft text-text">
                <td className="px-2 py-1">{c.chargeMaster.name}</td>
                <td className="px-2 py-1">{c.currency.code}</td>
                <td className="px-2 py-1">{c.qty.toString()}</td>
                <td className="px-2 py-1">{sale.toFixed(2)}</td>
                <td className="px-2 py-1">{cost.toFixed(2)}</td>
                <td className="px-2 py-1">{(sale - cost).toFixed(2)}</td>
                <td className="px-2 py-1 text-text-faint">
                  {c.saleVoucherId ? "Sale " : ""}
                  {c.costVoucherId ? "Cost " : ""}
                  {!c.saleVoucherId && !c.costVoucherId ? "—" : ""}
                </td>
                <td className="px-2 py-1 text-text-faint">{c.prorated ? "Yes" : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const ediTab = (
    <div>
      <form action={boundGenerateEdi} className="mb-4 flex max-w-xl gap-2">
        <select name="ediFormatId" required defaultValue="" className="flex-1">
          <option value="" disabled>
            {ediFormats.length === 0 ? "No EDI formats set up (Masters → EDI Formats)" : "Select EDI format…"}
          </option>
          {ediFormats.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Generate EDI
        </button>
      </form>
      <ul className="space-y-1 text-sm">
        {booking.ediExports.length === 0 && <li className="text-text-faint">No EDI files generated yet.</li>}
        {booking.ediExports.map((e) => (
          <li key={e.id} className="text-text">
            <a href={e.fileUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              {e.ediFormat.name}
            </a>{" "}
            <span className="text-text-faint">
              — {e.generatedAt.toLocaleString()} by {e.generatedBy.displayName}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  const quotationsTab = (
    <ul className="space-y-1 text-sm">
      {booking.quotations.length === 0 && <li className="text-text-faint">No quotations yet.</li>}
      {booking.quotations.map((q) => (
        <li key={q.id}>
          <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
            {q.quoteNo}
          </Link>{" "}
          <span className="text-text-faint">({q.status})</span>
        </li>
      ))}
    </ul>
  );

  const shipmentsTab = (
    <div>
      <form action={boundAttachShipment} className="mb-4 flex max-w-xl gap-2">
        <select name="shipmentId" required defaultValue="" className="flex-1">
          <option value="" disabled>
            {eligibleShipments.length === 0 ? "No eligible shipments" : "Select a shipment to attach…"}
          </option>
          {eligibleShipments.map((s) => (
            <option key={s.id} value={s.id}>
              {s.shipmentNo} — {s.clientOrg.name}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Attach
        </button>
      </form>
      <ul className="space-y-1 text-sm">
        {booking.childShipments.length === 0 && (
          <li className="text-text-faint">No shipments attached to this job yet.</li>
        )}
        {booking.childShipments.map((s) => (
          <li key={s.id} className="flex items-center gap-2 rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <Link href={`/bookings/${s.id}`} className="text-accent hover:underline">
              {s.shipmentNo}
            </Link>
            <span className="text-text-faint">{s.clientOrg.name}</span>
            <form action={boundDetachShipment.bind(null, s.id)} className="ml-auto">
              <button type="submit" className="text-danger hover:underline">
                Detach
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div>
      <div className="mb-4 flex items-start justify-between">
        <div>
          {showBackLink && (
            <Link href="/customer-service/enquiries" className="text-sm text-text-dim hover:text-text">
              ← Back
            </Link>
          )}
          <h1 className="mt-1 text-lg font-semibold text-text">{title}</h1>
          <p className="text-sm text-text-dim">
            {booking.clientOrg.name} · {booking.department.replaceAll("_", " ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-dim">
          <span>Enquiry: {booking.enquiryNo} ({booking.enquiryStatus})</span>
          {booking.shipmentNo && (
            <span>· Shipment: {booking.shipmentNo} ({booking.shipmentStatus})</span>
          )}
          {booking.jobNo && <span>· Job: {booking.jobNo} ({booking.jobStatus})</span>}
        </div>
      </div>

      {booking.parentBooking && (
        <p className="mb-4 text-sm text-text-dim">
          Attached to Job{" "}
          <Link href={`/bookings/${booking.parentBooking.id}`} className="text-accent hover:underline">
            {booking.parentBooking.jobNo}
          </Link>
        </p>
      )}

      <div className="mb-4 flex gap-2">
        <form action={boundGenerateQuotation}>
          <button
            type="submit"
            className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
          >
            Generate Quotation
          </button>
        </form>
        {!booking.shipmentNo && (
          <form action={boundGenerateShipment}>
            <button
              type="submit"
              className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
            >
              Generate Shipment
            </button>
          </form>
        )}
        {!booking.jobNo && (
          <form action={boundGenerateJob}>
            <button
              type="submit"
              className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
            >
              Generate Job
            </button>
          </form>
        )}
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1">
          <TabStrip
            tabs={[
              { key: "general", label: "General", content: generalTab },
              { key: "parties", label: "Organization", content: partiesTab },
              { key: "containers", label: "Containers", content: containersTab },
              { key: "charges", label: "Costing", content: chargesTab },
              { key: "quotations", label: "Quote List", content: quotationsTab },
              ...(booking.jobNo ? [{ key: "shipments", label: "Shipments", content: shipmentsTab }] : []),
              ...(booking.jobNo ? [{ key: "edi", label: "EDI", content: ediTab }] : []),
            ]}
          />
        </div>
        <RecordSidebar entityType="Booking" entityId={booking.id} pathname={`/bookings/${booking.id}`} />
      </div>
    </div>
  );
}
