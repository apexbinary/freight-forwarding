import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 04-reference-field-inventory.md D6 "Cargo Tracking - Air" — a single MAWB
// No. field whose result is a tracking status for that one shipment, not a
// grid (same underlying lookup as Operations Track-Trace, scoped to MBL No.
// only since MAWB = MBL for air here).
export default async function CargoTrackingAirPage({
  searchParams,
}: {
  searchParams: Promise<{ mawbNo?: string }>;
}) {
  const session = await getSession();
  if (!session) return null;

  const { mawbNo } = await searchParams;

  const booking = mawbNo
    ? await prisma.booking.findFirst({
        where: { companyId: session.companyId, department: { in: ["AIR_EXPORT", "AIR_IMPORT"] }, mblNo: mawbNo },
        include: { clientOrg: true, pol: true, pod: true },
      })
    : null;

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Cargo Tracking - Air</h1>
      <p className="mb-4 text-sm text-text-dim">Track with MAWB No.</p>

      <form className="mb-6 flex max-w-xl gap-2">
        <input name="mawbNo" defaultValue={mawbNo ?? ""} placeholder="MAWB No." className="flex-1" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Track
        </button>
      </form>

      {mawbNo && !booking && <p className="text-sm text-text-faint">No air shipment found for MAWB &quot;{mawbNo}&quot;.</p>}

      {booking && (
        <div className="max-w-xl rounded-lg border border-border p-4 text-sm">
          <div className="mb-2">
            <Link href={`/bookings/${booking.id}`} className="text-accent hover:underline">
              {booking.jobNo ?? booking.shipmentNo ?? booking.enquiryNo}
            </Link>
          </div>
          <div className="text-text-dim">Client: {booking.clientOrg.name}</div>
          <div className="text-text-dim">
            {booking.pol?.code ?? "—"} → {booking.pod?.code ?? "—"}
          </div>
          <div className="text-text-dim">Operational Status: {booking.operationalStatus ?? "—"}</div>
        </div>
      )}
    </div>
  );
}
