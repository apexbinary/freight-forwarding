import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { TabStrip } from "@/components/detail/TabStrip";
import { RecordSidebar } from "@/components/RecordSidebar";
import { GenerateQuotationModal } from "@/components/bookings/GenerateQuotationModal";
import { GenerateShipmentModal } from "@/components/bookings/GenerateShipmentModal";
import { GenerateJobModal } from "@/components/bookings/GenerateJobModal";
import {
  updateBookingHeader,
  generateQuotation,
  generateShipment,
  generateJob,
  addBookingParty,
  addBookingContainer,
  addBookingCharge,
  updateBookingCharge,
  attachShipment,
  detachShipment,
  generateProrate,
  generateEdi,
} from "@/app/(app)/bookings/actions";
import { updateOperationalStatus } from "@/app/(app)/operations/actions";
import { applyChargeTemplateToBooking } from "@/app/(app)/documentation/actions";
import { OPERATIONAL_STATUS_OPTIONS } from "@/lib/operations/operationalStatus";

const DEPARTMENT_OPTIONS: { value: string; label: string }[] = [
  { value: "AIR_EXPORT", label: "AIR EXPORT" },
  { value: "AIR_IMPORT", label: "AIR IMPORT" },
  { value: "LCL_EXPORT", label: "LCL EXPORT" },
  { value: "LCL_IMPORT", label: "LCL IMPORT" },
  { value: "SEA_EXPORT_FCL", label: "SEA EXPORT FULL CONTAINER LOAD" },
  { value: "SEA_IMPORT_FCL", label: "SEA IMPORT FULL CONTAINER LOAD" },
  { value: "TRANSPORTATION", label: "TRANSPORTATION" },
];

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

const ENQUIRY_STATUS_OPTIONS = [
  "PENDING",
  "FLOATED",
  "QUOTED",
  "APPROVED",
  "BUDGETARY",
  "CONFIRMED",
  "CREATED",
  "DRAFT",
  "VERIFIED",
  "SENT_FOR_REVIEW",
  "FOLLOW_UP_1",
  "FOLLOW_UP_2",
  "FOLLOW_UP_3",
  "CANCELLED",
  "LOST",
  "NO_RESPONSE",
];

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
      quotations: { include: { createdBy: true }, orderBy: { createdAt: "asc" } },
      parentBooking: true,
      childShipments: { include: { clientOrg: true } },
      ediExports: { include: { ediFormat: true, generatedBy: true }, orderBy: { generatedAt: "desc" } },
    },
  });
  if (!booking) notFound();

  const [
    organizations,
    locations,
    vessels,
    voyages,
    containerTypes,
    commodities,
    chargeMasters,
    currencies,
    eligibleShipments,
    ediFormats,
    chargeTemplates,
    branches,
    users,
    clientAddresses,
  ] =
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
      prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
      prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
      prisma.organizationAddress.findMany({ where: { organizationId: booking.clientOrgId } }),
    ]);

  const shipper = booking.parties.find((p) => p.type === "SHIPPER");
  const consignee = booking.parties.find((p) => p.type === "CONSIGNEE");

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
    <form action={boundUpdateHeader} className="flex max-w-2xl flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">General</div>
        <div className="grid grid-cols-2 gap-3 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Branch</label>
            <select name="branchId" defaultValue={booking.branchId}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Department</label>
            <select name="department" defaultValue={booking.department}>
              {DEPARTMENT_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Enquiry Date</label>
            <input name="enquiryDate" type="date" defaultValue={fmt(booking.enquiryDate)} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Status</label>
            <select name="enquiryStatus" defaultValue={booking.enquiryStatus}>
              {ENQUIRY_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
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
            <label className="text-xs text-text-dim">Origin</label>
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
            <label className="text-xs text-text-dim">Destination</label>
            <select name="podId" defaultValue={booking.podId ?? ""}>
              <option value="">—</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} — {l.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 flex flex-col gap-1">
            <label className="text-xs text-text-dim">Internal Remarks</label>
            <input name="internalRemarks" defaultValue={booking.internalRemarks ?? ""} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Save
        </button>
      </div>
    </form>
  );

  const enquiryDetailsTab = (
    <form action={boundUpdateHeader} className="flex max-w-3xl flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Enquiry Details</div>
        <div className="grid grid-cols-2 gap-3 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Branch</label>
            <select name="branchId" defaultValue={booking.branchId}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Department</label>
            <select name="department" defaultValue={booking.department}>
              {DEPARTMENT_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Enquiry Date</label>
            <input name="enquiryDate" type="date" defaultValue={fmt(booking.enquiryDate)} />
          </div>
          <div className="flex flex-col gap-1">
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
            <label className="text-xs text-text-dim">Address</label>
            <select name="clientAddressId" defaultValue={booking.clientAddressId ?? ""}>
              <option value="">—</option>
              {clientAddresses.map((a) => (
                <option key={a.id} value={a.id}>
                  {[a.type, a.line1].filter(Boolean).join(" / ") || a.type}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Shipper</label>
            <select name="shipperOrgId" defaultValue={shipper?.orgId ?? ""}>
              <option value="">—</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Consignee</label>
            <select name="consigneeOrgId" defaultValue={consignee?.orgId ?? ""}>
              <option value="">—</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Save
        </button>
      </div>
    </form>
  );

  const routeScheduleTab = (
    <form action={boundUpdateHeader} className="flex max-w-3xl flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Route &amp; Schedule</div>
        <div className="grid grid-cols-2 gap-3 p-3">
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
            <label className="text-xs text-text-dim">Place of Delivery</label>
            <select name="placeOfDeliveryId" defaultValue={booking.placeOfDeliveryId ?? ""}>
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
            <label className="text-xs text-text-dim">Flight No</label>
            <input name="flightNo" defaultValue={booking.flightNo ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Flight Name</label>
            <input name="flightName" defaultValue={booking.flightName ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">ETD</label>
            <input name="etd" type="date" defaultValue={fmt(booking.etd)} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">ETA</label>
            <input name="eta" type="date" defaultValue={fmt(booking.eta)} />
          </div>
        </div>
      </div>

      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Remarks</div>
        <div className="flex flex-col gap-3 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Internal Remarks</label>
            <input name="internalRemarks" defaultValue={booking.internalRemarks ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Remarks</label>
            <input name="remarks" defaultValue={booking.remarks ?? ""} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Save
        </button>
      </div>
    </form>
  );

  const plannedContainerTab = (
    <form action={boundUpdateHeader} className="flex max-w-3xl flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Planned Container / Consignment</div>
        <div className="grid grid-cols-2 gap-3 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Salesperson</label>
            <select name="salesPersonId" defaultValue={booking.salesPersonId ?? ""}>
              <option value="">—</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Sales Coordinator</label>
            <select name="salesCoordinatorId" defaultValue={booking.salesCoordinatorId ?? ""}>
              <option value="">—</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Price Coordinator</label>
            <select name="pricingCoordinatorId" defaultValue={booking.pricingCoordinatorId ?? ""}>
              <option value="">—</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Network Name</label>
            <input name="networkName" defaultValue={booking.networkName ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">No. of Pcs</label>
            <input name="plannedPcs" type="number" defaultValue={booking.plannedPcs ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Gross Weight</label>
            <div className="flex gap-1">
              <input
                name="grossWeight"
                type="number"
                step="0.01"
                defaultValue={booking.grossWeight?.toString() ?? ""}
                className="flex-1"
              />
              <input name="grossWeightUnit" defaultValue={booking.grossWeightUnit ?? "KGS"} className="w-16" aria-label="Gross Weight unit" />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Volume Weight</label>
            <div className="flex gap-1">
              <input
                name="volumeWeight"
                type="number"
                step="0.01"
                defaultValue={booking.volumeWeight?.toString() ?? ""}
                className="flex-1"
              />
              <input name="volumeWeightUnit" defaultValue={booking.volumeWeightUnit ?? "CBM"} className="w-16" aria-label="Volume Weight unit" />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Volume</label>
            <input name="volume" type="number" step="0.001" defaultValue={booking.volume?.toString() ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Container Type</label>
            <select name="plannedContainerTypeId" defaultValue={booking.plannedContainerTypeId ?? ""}>
              <option value="">—</option>
              {containerTypes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.isoCode} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">No. of Containers</label>
            <input name="plannedNoOfContainers" type="number" defaultValue={booking.plannedNoOfContainers ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Chargeable Unit</label>
            <input name="chargeableUnit" defaultValue={booking.chargeableUnit ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">HS Code</label>
            <input name="hsCode" defaultValue={booking.hsCode ?? ""} />
          </div>
          <div className="col-span-2 flex flex-col gap-1">
            <label className="text-xs text-text-dim">Commodity Description</label>
            <textarea name="commodityDescription" defaultValue={booking.commodityDescription ?? ""} rows={2} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Save
        </button>
      </div>
    </form>
  );

  const partiesTab = (
    <div className="flex flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Add Party</div>
        <form action={boundAddParty} className="flex items-end gap-2 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Type</label>
            <select name="type" required defaultValue="">
              <option value="" disabled>
                Select…
              </option>
              {["CLIENT", "SHIPPER", "CONSIGNEE", "NOTIFY1", "NOTIFY2", "AGENT", "CHA", "TRANSPORTER", "CARRIER", "OTHER"].map(
                (t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                )
              )}
            </select>
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <label className="text-xs text-text-dim">Organization</label>
            <select name="orgId" required defaultValue="" className="w-full">
              <option value="" disabled>
                Select…
              </option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
            Add
          </button>
        </form>
      </div>

      <div className="rounded-md border border-border">
        <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">Parties</div>
        <table className="w-full max-w-xl text-left text-sm">
          <thead className="text-text-faint">
            <tr>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Organization</th>
            </tr>
          </thead>
          <tbody>
            {booking.parties.length === 0 && (
              <tr>
                <td colSpan={2} className="px-3 py-4 text-text-faint">
                  No parties yet.
                </td>
              </tr>
            )}
            {booking.parties.map((p) => (
              <tr key={p.id} className="border-t border-border-soft text-text">
                <td className="px-3 py-2 text-text-dim">{p.type}</td>
                <td className="px-3 py-2 font-medium">{p.org.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const containersTab = (
    <div className="flex flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Operational Status</div>
        <form action={boundUpdateOperationalStatus} className="flex items-end gap-2 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Status</label>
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
          <button type="submit" className="rounded-md border border-border px-4 py-2 text-sm text-text hover:bg-bg-2">
            Update
          </button>
        </form>
      </div>

      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Add Container</div>
        <form action={boundAddContainer} className="grid max-w-2xl grid-cols-3 gap-2 p-3">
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
          <button type="submit" className="col-span-3 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
            Add Container
          </button>
        </form>
      </div>

      <div className="rounded-md border border-border">
        <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">Containers</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-text-faint">
              <tr>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Container No.</th>
                <th className="px-3 py-2 text-right">Pcs</th>
                <th className="px-3 py-2 text-right">Gross Weight</th>
                <th className="px-3 py-2">Commodity</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {booking.containers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-text-faint">
                    No containers yet.
                  </td>
                </tr>
              )}
              {booking.containers.map((c) => (
                <tr key={c.id} className="border-t border-border-soft text-text">
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        c.isActual ? "bg-accent/10 text-accent" : "bg-bg-2 text-text-dim"
                      }`}
                    >
                      {c.isActual ? "Actual" : "Planned"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-text-dim">{c.containerType?.isoCode ?? "—"}</td>
                  <td className="px-3 py-2 font-medium">{c.containerNo ?? "—"}</td>
                  <td className="px-3 py-2 text-right text-text-dim">{c.pcs ?? 0}</td>
                  <td className="px-3 py-2 text-right text-text-dim">{c.grossWeight?.toString() ?? "0"} kg</td>
                  <td className="px-3 py-2 text-text-dim">{c.commodity?.description ?? "—"}</td>
                  <td className="px-3 py-2">
                    <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
                      Log Activity
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const chargesTab = (
    <div className="flex flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Add Charge</div>
        <form action={boundAddCharge} className="flex flex-wrap items-end gap-2 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Charge</label>
            <select name="chargeMasterId" required defaultValue="">
              <option value="" disabled>
                Select…
              </option>
              {chargeMasters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Currency</label>
            <select name="currencyId" required defaultValue="">
              <option value="" disabled>
                Select…
              </option>
              {currencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Qty</label>
            <input name="qty" type="number" step="0.01" defaultValue="1" className="w-20" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Sale Rate</label>
            <input name="saleRate" type="number" step="0.01" className="w-28" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Cost Rate</label>
            <input name="costRate" type="number" step="0.01" className="w-28" />
          </div>
          <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
            Add Charge
          </button>
        </form>

        {chargeTemplates.length > 0 && (
          <form action={boundApplyChargeTemplate} className="flex items-end gap-2 border-t border-border-soft p-3">
            <div className="flex flex-1 flex-col gap-1">
              <label className="text-xs text-text-dim">Charge Template</label>
              <select name="chargeTemplateId" required defaultValue="" className="max-w-xs">
                <option value="" disabled>
                  Select…
                </option>
                {chargeTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="rounded-md border border-border px-4 py-2 text-sm text-text hover:bg-bg-2">
              Apply Template
            </button>
          </form>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/accounts/vouchers/sales-invoice?bookingId=${booking.id}`}
          className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
        >
          Create Sales Invoice
        </Link>
        <Link
          href={`/accounts/vouchers/purchase-invoice?bookingId=${booking.id}`}
          className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
        >
          Create Purchase Invoice
        </Link>
        {booking.jobNo && booking.childShipments.length > 0 && (
          <form action={boundGenerateProrate}>
            <button type="submit" className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2">
              Generate Prorate
            </button>
          </form>
        )}
      </div>

      <div className="rounded-md border border-border">
        <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">Charges</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-text-faint">
              <tr>
                <th className="px-3 py-2">Charge</th>
                <th className="px-3 py-2">Ccy</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Sale Rate</th>
                <th className="px-3 py-2 text-right">Cost Rate</th>
                <th className="px-3 py-2 text-right">GP</th>
                <th className="px-3 py-2">Invoiced</th>
                <th className="px-3 py-2">Prorated</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {booking.charges.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-3 py-4 text-text-faint">
                    No charges yet.
                  </td>
                </tr>
              )}
              {booking.charges.map((c) => {
                const sale = Number(c.qty) * Number(c.saleRate);
                const cost = Number(c.qty) * Number(c.costRate);
                const gp = sale - cost;
                const formId = `charge-${c.id}`;
                const boundUpdateCharge = updateBookingCharge.bind(null, booking.id, c.id);
                const locked = Boolean(c.saleVoucherId || c.costVoucherId);
                return (
                  <tr key={c.id} className="border-t border-border-soft text-text">
                    <td className="px-3 py-2 font-medium">
                      <form id={formId} action={boundUpdateCharge} />
                      {c.chargeMaster.name}
                    </td>
                    <td className="px-3 py-2">
                      <select name="currencyId" form={formId} defaultValue={c.currencyId} disabled={locked} className="w-20">
                        {currencies.map((cu) => (
                          <option key={cu.id} value={cu.id}>
                            {cu.code}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        name="qty"
                        form={formId}
                        type="number"
                        step="0.01"
                        defaultValue={c.qty.toString()}
                        disabled={locked}
                        className="w-16 text-right"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        name="saleRate"
                        form={formId}
                        type="number"
                        step="0.01"
                        defaultValue={c.saleRate.toString()}
                        disabled={locked}
                        className="w-24 text-right"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        name="costRate"
                        form={formId}
                        type="number"
                        step="0.01"
                        defaultValue={c.costRate.toString()}
                        disabled={locked}
                        className="w-24 text-right"
                      />
                    </td>
                    <td className={`px-3 py-2 text-right font-medium ${gp >= 0 ? "text-success" : "text-danger"}`}>
                      {gp.toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      <span className="flex flex-wrap gap-1">
                        {c.saleVoucherId && (
                          <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent">Sale</span>
                        )}
                        {c.costVoucherId && (
                          <span className="rounded-full bg-bg-2 px-2 py-0.5 text-xs text-text-dim">Cost</span>
                        )}
                        {!c.saleVoucherId && !c.costVoucherId && <span className="text-text-faint">—</span>}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-text-faint">{c.prorated ? "Yes" : "—"}</td>
                    <td className="px-3 py-2">
                      {locked ? (
                        <span title="Invoiced charges can't be edited" className="text-text-faint">
                          Locked
                        </span>
                      ) : (
                        <button type="submit" form={formId} className="text-accent hover:underline">
                          Save
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const ediTab = (
    <div className="flex flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Generate EDI</div>
        <form action={boundGenerateEdi} className="flex items-end gap-2 p-3">
          <div className="flex flex-1 flex-col gap-1">
            <label className="text-xs text-text-dim">EDI Format</label>
            <select name="ediFormatId" required defaultValue="" className="w-full max-w-xs">
              <option value="" disabled>
                {ediFormats.length === 0 ? "No EDI formats set up (Masters → EDI Formats)" : "Select…"}
              </option>
              {ediFormats.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
            Generate EDI
          </button>
        </form>
      </div>

      <div className="rounded-md border border-border">
        <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">EDI Exports</div>
        <table className="w-full text-left text-sm">
          <thead className="text-text-faint">
            <tr>
              <th className="px-3 py-2">Format</th>
              <th className="px-3 py-2">Generated On</th>
              <th className="px-3 py-2">Generated By</th>
            </tr>
          </thead>
          <tbody>
            {booking.ediExports.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-4 text-text-faint">
                  No EDI files generated yet.
                </td>
              </tr>
            )}
            {booking.ediExports.map((e) => (
              <tr key={e.id} className="border-t border-border-soft text-text">
                <td className="px-3 py-2 font-medium">
                  <a href={e.fileUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                    {e.ediFormat.name}
                  </a>
                </td>
                <td className="px-3 py-2 text-text-dim">{e.generatedAt.toLocaleString()}</td>
                <td className="px-3 py-2 text-text-dim">{e.generatedBy.displayName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const quotationsTab = (
    <div className="rounded-md border border-border">
      <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">Quotations</div>
      <table className="w-full max-w-2xl text-left text-sm">
        <thead className="text-text-faint">
          <tr>
            <th className="px-3 py-2">Quote No</th>
            <th className="px-3 py-2">Created Date</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Created By</th>
          </tr>
        </thead>
        <tbody>
          {booking.quotations.length === 0 && (
            <tr>
              <td colSpan={4} className="px-3 py-4 text-text-faint">
                No quotations yet.
              </td>
            </tr>
          )}
          {booking.quotations.map((q) => (
            <tr key={q.id} className="border-t border-border-soft text-text">
              <td className="px-3 py-2 font-medium">
                <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
                  {q.quoteNo}
                </Link>
              </td>
              <td className="px-3 py-2 text-text-dim">{q.createdAt.toLocaleDateString()}</td>
              <td className="px-3 py-2">
                <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent">{q.status}</span>
              </td>
              <td className="px-3 py-2 text-text-dim">{q.createdBy?.displayName ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const shipmentTab = (
    <form action={boundUpdateHeader} className="flex max-w-2xl flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Shipment</div>
        <div className="grid grid-cols-2 gap-3 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Shipment No</label>
            <input value={booking.shipmentNo ?? ""} disabled />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Shipment Date</label>
            <input name="shipmentDate" type="date" defaultValue={fmt(booking.shipmentDate)} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">BL Status</label>
            <select name="blStatus" defaultValue={booking.blStatus ?? ""}>
              <option value="">—</option>
              {BL_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">HBL No</label>
            <input name="hblNo" defaultValue={booking.hblNo ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">HBL Date</label>
            <input name="hblDate" type="date" defaultValue={fmt(booking.hblDate)} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Save
        </button>
      </div>
    </form>
  );

  const jobTab = (
    <form action={boundUpdateHeader} className="flex max-w-2xl flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Job</div>
        <div className="grid grid-cols-2 gap-3 p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Job No</label>
            <input value={booking.jobNo ?? ""} disabled />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Job Date</label>
            <input name="jobDate" type="date" defaultValue={fmt(booking.jobDate)} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">Job Status</label>
            <input name="jobStatus" defaultValue={booking.jobStatus ?? ""} />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
          Save
        </button>
      </div>
    </form>
  );

  const shipmentsTab = (
    <div className="flex flex-col gap-4">
      <div className="rounded-md border border-border">
        <div className="bg-accent/10 px-3 py-1.5 text-sm font-medium text-accent">Attach Shipment</div>
        <form action={boundAttachShipment} className="flex items-end gap-2 p-3">
          <div className="flex flex-1 flex-col gap-1">
            <label className="text-xs text-text-dim">Shipment</label>
            <select name="shipmentId" required defaultValue="" className="w-full max-w-sm">
              <option value="" disabled>
                {eligibleShipments.length === 0 ? "No eligible shipments" : "Select…"}
              </option>
              {eligibleShipments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shipmentNo} — {s.clientOrg.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90">
            Attach
          </button>
        </form>
      </div>

      <div className="rounded-md border border-border">
        <div className="bg-accent/20 px-3 py-1.5 text-sm font-medium text-text">Attached Shipments</div>
        <table className="w-full max-w-xl text-left text-sm">
          <thead className="text-text-faint">
            <tr>
              <th className="px-3 py-2">Shipment No</th>
              <th className="px-3 py-2">Client</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {booking.childShipments.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-4 text-text-faint">
                  No shipments attached to this job yet.
                </td>
              </tr>
            )}
            {booking.childShipments.map((s) => (
              <tr key={s.id} className="border-t border-border-soft text-text">
                <td className="px-3 py-2 font-medium">
                  <Link href={`/bookings/${s.id}`} className="text-accent hover:underline">
                    {s.shipmentNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text-dim">{s.clientOrg.name}</td>
                <td className="px-3 py-2">
                  <form action={boundDetachShipment.bind(null, s.id)}>
                    <button type="submit" className="text-danger hover:underline">
                      Detach
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
        <GenerateQuotationModal
          action={boundGenerateQuotation}
          initialCharges={booking.charges.map((c) => ({
            id: c.id,
            chargeMasterId: c.chargeMasterId,
            currencyId: c.currencyId,
            qty: c.qty.toString(),
            saleRate: c.saleRate.toString(),
          }))}
          chargeMasters={chargeMasters.map((c) => ({ value: c.id, label: c.name }))}
          currencies={currencies.map((c) => ({ value: c.id, label: c.code }))}
        />
        {!booking.shipmentNo && <GenerateShipmentModal action={boundGenerateShipment} />}
        {!booking.jobNo && <GenerateJobModal action={boundGenerateJob} />}
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="min-w-0 flex-1">
          <TabStrip
            tabs={[
              { key: "general", label: "General", content: generalTab },
              { key: "quotations", label: "Quote List", content: quotationsTab },
              { key: "charges", label: "Costing", content: chargesTab },
              { key: "enquiryDetails", label: "Enquiry", content: enquiryDetailsTab },
              { key: "routeSchedule", label: "Route", content: routeScheduleTab },
              { key: "plannedContainer", label: "Cargo Plan", content: plannedContainerTab },
              { key: "parties", label: "Organization", content: partiesTab },
              { key: "containers", label: "Containers", content: containersTab },
              ...(booking.shipmentNo ? [{ key: "shipment", label: "Shipment", content: shipmentTab }] : []),
              ...(booking.jobNo ? [{ key: "job", label: "Job", content: jobTab }] : []),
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
