import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadTruckPositions } from "../actions";

// 04-reference-field-inventory.md D15 "Truck Position Upload" — paste-box
// bulk upload, same two-input-style convention as the other bulk-upload
// screens already in this app (one row per line: jobNo,truckNo,position,date).
export default async function TruckPositionUploadPage() {
  const session = await getSession();
  if (!session) return null;

  const recent = await prisma.truckPosition.findMany({
    where: { booking: { companyId: session.companyId } },
    include: { booking: true },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Truck Position Upload</h1>
      <p className="mb-4 text-sm text-text-dim">
        Paste one row per line: <code>jobNo,truckNo,position,date</code> (date optional, defaults to now).
      </p>

      <form action={uploadTruckPositions} className="mb-6 flex max-w-xl flex-col gap-2">
        <textarea name="rows" rows={8} placeholder="JOB2600001,KA01AB1234,Chennai Port,2026-12-01" className="font-mono text-xs" />
        <button type="submit" className="w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Upload
        </button>
      </form>

      <h2 className="mb-2 text-sm font-semibold text-text">Recent Uploads</h2>
      <ul className="max-w-xl space-y-1 text-sm">
        {recent.length === 0 && <li className="text-text-faint">No truck positions uploaded yet.</li>}
        {recent.map((t) => (
          <li key={t.id} className="rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span className="text-text-faint">[{t.recordedAt.toLocaleDateString()}]</span> {t.booking.jobNo ?? "—"} · {t.truckNo} ·{" "}
            {t.position}
          </li>
        ))}
      </ul>
    </div>
  );
}
