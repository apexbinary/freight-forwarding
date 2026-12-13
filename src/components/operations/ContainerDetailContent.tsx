import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { addContainerActivity, addContainerMovement, updateContainerEdiData } from "@/app/(app)/operations/actions";

const ACTIVITY_TYPES = [
  "EXPORT_CARGO_RECEIPT",
  "IMPORT_CARGO_DELIVERY",
  "EXPORT_CONTAINER_LOADING",
  "IMPORT_CONTAINER_UNLOADING",
  "CARTING",
] as const;

const MOVEMENT_CODES = [
  { value: "EMPTY_DEPOT", label: "MT - Empty Depot" },
  { value: "DELIVERY_LOCATION", label: "CU - Delivery Location" },
  { value: "YARD", label: "YD - Yard" },
  { value: "CONTAINER_TERMINAL", label: "CT - Container Terminal" },
] as const;

export async function ContainerDetailContent({ id, showBackLink = true }: { id: string; showBackLink?: boolean }) {
  const session = await getSession();
  if (!session) notFound();

  const container = await prisma.bookingContainer.findFirst({
    where: { id, booking: { companyId: session.companyId } },
    include: {
      booking: { include: { clientOrg: true } },
      containerType: true,
      commodity: true,
      activities: { orderBy: { activityDate: "desc" } },
      movements: { orderBy: { movementDate: "desc" } },
      ediData: true,
    },
  });
  if (!container) notFound();

  const boundAddActivity = addContainerActivity.bind(null, container.id);
  const boundAddMovement = addContainerMovement.bind(null, container.id);
  const boundUpdateEdiData = updateContainerEdiData.bind(null, container.id);
  const movementCodeLabel = (code: string) => MOVEMENT_CODES.find((m) => m.value === code)?.label ?? code;
  const edi = container.ediData;
  const fmtDate = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

  return (
    <div>
      {showBackLink && (
        <Link href="/operations/containers" className="text-sm text-text-dim hover:text-text">
          ← Back
        </Link>
      )}
      <h1 className="mt-1 mb-1 text-lg font-semibold text-text">{container.containerNo ?? "Unnamed Container"}</h1>
      <p className="mb-4 text-sm text-text-dim">
        <Link href={`/bookings/${container.booking.id}`} className="text-accent hover:underline">
          {container.booking.jobNo ?? container.booking.shipmentNo ?? container.booking.enquiryNo}
        </Link>{" "}
        · {container.booking.clientOrg.name}
      </p>

      <div className="mb-6 grid max-w-xl grid-cols-2 gap-4 text-sm">
        <div>
          <div className="text-text-faint">Type</div>
          <div className="text-text">{container.containerType?.isoCode ?? "—"}</div>
        </div>
        <div>
          <div className="text-text-faint">Seal No.</div>
          <div className="text-text">{container.sealNo ?? "—"}</div>
        </div>
        <div>
          <div className="text-text-faint">Pcs / Gross Weight</div>
          <div className="text-text">
            {container.pcs ?? "—"} / {container.grossWeight?.toString() ?? "—"}
          </div>
        </div>
        <div>
          <div className="text-text-faint">Commodity</div>
          <div className="text-text">{container.commodity?.description ?? "—"}</div>
        </div>
        <div>
          <div className="text-text-faint">Planned / Actual</div>
          <div className="text-text">{container.isActual ? "Actual" : "Planned"}</div>
        </div>
      </div>

      <h2 className="mb-2 text-sm font-semibold text-text">Activity Log</h2>
      <form action={boundAddActivity} className="mb-4 flex max-w-2xl flex-wrap gap-2">
        <select name="activityType" required defaultValue="">
          <option value="" disabled>
            Activity…
          </option>
          {ACTIVITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <input name="activityDate" type="date" required />
        <input name="terminal" placeholder="Terminal / CFS" />
        <input name="remarks" placeholder="Remarks" className="flex-1" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Activity
        </button>
      </form>

      <ul className="mb-8 max-w-2xl space-y-1 text-sm">
        {container.activities.length === 0 && <li className="text-text-faint">No activities logged yet.</li>}
        {container.activities.map((a) => (
          <li key={a.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{a.activityDate.toLocaleDateString()}]</span>{" "}
            {a.activityType.replaceAll("_", " ")} {a.terminal && `· ${a.terminal}`} {a.remarks && `· ${a.remarks}`}
          </li>
        ))}
      </ul>

      <h2 className="mb-2 text-sm font-semibold text-text">Container Movement</h2>
      <p className="mb-2 text-xs text-text-faint">
        Drayage/trucking leg between a pickup point and a delivery point — distinct from the Activity Log above,
        which tracks cargo-level receipt/loading/unloading/delivery events (fresacloud.com&apos;s Export Container
        Movement report).
      </p>
      <form action={boundAddMovement} className="mb-4 flex max-w-2xl flex-wrap gap-2">
        <select name="pickupCode" required defaultValue="">
          <option value="" disabled>
            Pickup Code…
          </option>
          {MOVEMENT_CODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <select name="deliveryCode" required defaultValue="">
          <option value="" disabled>
            Delivery Code…
          </option>
          {MOVEMENT_CODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <input name="movementDate" type="date" required />
        <input name="remarks" placeholder="Remarks" className="flex-1" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Movement
        </button>
      </form>

      <ul className="mb-8 max-w-2xl space-y-1 text-sm">
        {container.movements.length === 0 && <li className="text-text-faint">No movements logged yet.</li>}
        {container.movements.map((m) => (
          <li key={m.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{m.movementDate.toLocaleDateString()}]</span>{" "}
            {movementCodeLabel(m.pickupCode)} → {movementCodeLabel(m.deliveryCode)} {m.remarks && `· ${m.remarks}`}
          </li>
        ))}
      </ul>

      <h2 className="mb-2 text-sm font-semibold text-text">EDI Data</h2>
      <p className="mb-2 text-xs text-text-faint">
        The generic container-EDI field set (confirmed via the real app&apos;s India IAL screen) — feeds the Generate
        EDI action on this container&apos;s booking.
      </p>
      <form action={boundUpdateEdiData} className="grid max-w-3xl grid-cols-3 gap-2">
        <input name="vesselVisit" placeholder="Vessel Visit" defaultValue={edi?.vesselVisit ?? ""} />
        <input name="outboundVesselVisit" placeholder="Outbound Vessel Visit" defaultValue={edi?.outboundVesselVisit ?? ""} />
        <input name="operatorCode" placeholder="Operator Code" defaultValue={edi?.operatorCode ?? ""} />
        <input name="shippingStatusCode" placeholder="Shipping Status Code" defaultValue={edi?.shippingStatusCode ?? ""} />
        <input name="loadStatus" placeholder="Load Status" defaultValue={edi?.loadStatus ?? ""} />
        <input name="vesselBayLocation" placeholder="Vessel Bay Location" defaultValue={edi?.vesselBayLocation ?? ""} />
        <input name="cfsOperator" placeholder="CFS Operator" defaultValue={edi?.cfsOperator ?? ""} />
        <input name="transitCode" placeholder="Transit Code" defaultValue={edi?.transitCode ?? ""} />
        <input name="departureMode" placeholder="Departure Mode" defaultValue={edi?.departureMode ?? ""} />
        <input name="declaredSealNumber1" placeholder="Declared Seal No. 1" defaultValue={edi?.declaredSealNumber1 ?? ""} />
        <input name="declaredSealNumber2" placeholder="Declared Seal No. 2" defaultValue={edi?.declaredSealNumber2 ?? ""} />
        <input name="declaredSealNumber3" placeholder="Declared Seal No. 3" defaultValue={edi?.declaredSealNumber3 ?? ""} />
        <input name="temp" placeholder="Temp" defaultValue={edi?.temp ?? ""} />
        <input name="tempUom" placeholder="Temp UOM" defaultValue={edi?.tempUom ?? ""} />
        <input name="imcoClass" placeholder="IMCO Class" defaultValue={edi?.imcoClass ?? ""} />
        <input name="vgm" type="number" step="0.01" placeholder="VGM" defaultValue={edi?.vgm?.toString() ?? ""} />
        <input name="vgmDate" type="date" placeholder="VGM Date" defaultValue={fmtDate(edi?.vgmDate)} />
        <input name="vgmParty" placeholder="VGM Party" defaultValue={edi?.vgmParty ?? ""} />
        <input name="bookingNo" placeholder="Booking No." defaultValue={edi?.bookingNo ?? ""} />
        <input name="boxAgentName" placeholder="Box Agent Name" defaultValue={edi?.boxAgentName ?? ""} />
        <input name="railOperatorCode" placeholder="Rail Operator Code" defaultValue={edi?.railOperatorCode ?? ""} />
        <button type="submit" className="col-span-3 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Save EDI Data
        </button>
      </form>
    </div>
  );
}
