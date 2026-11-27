import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { addContainerActivity } from "../../actions";

const ACTIVITY_TYPES = [
  "EXPORT_CARGO_RECEIPT",
  "IMPORT_CARGO_DELIVERY",
  "EXPORT_CONTAINER_LOADING",
  "IMPORT_CONTAINER_UNLOADING",
] as const;

export default async function ContainerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) notFound();

  const container = await prisma.bookingContainer.findFirst({
    where: { id, booking: { companyId: session.companyId } },
    include: {
      booking: { include: { clientOrg: true } },
      containerType: true,
      commodity: true,
      activities: { orderBy: { activityDate: "desc" } },
    },
  });
  if (!container) notFound();

  const boundAddActivity = addContainerActivity.bind(null, container.id);

  return (
    <div>
      <Link href="/operations/containers" className="text-sm text-text-dim hover:text-text">
        ← Back
      </Link>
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

      <ul className="max-w-2xl space-y-1 text-sm">
        {container.activities.length === 0 && <li className="text-text-faint">No activities logged yet.</li>}
        {container.activities.map((a) => (
          <li key={a.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{a.activityDate.toLocaleDateString()}]</span>{" "}
            {a.activityType.replaceAll("_", " ")} {a.terminal && `· ${a.terminal}`} {a.remarks && `· ${a.remarks}`}
          </li>
        ))}
      </ul>
    </div>
  );
}
