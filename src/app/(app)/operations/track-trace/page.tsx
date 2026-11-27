import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function TrackTracePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const results =
    q && q.trim()
      ? await prisma.booking.findMany({
          where: {
            companyId: session.companyId,
            OR: [
              { enquiryNo: { contains: q, mode: "insensitive" } },
              { shipmentNo: { contains: q, mode: "insensitive" } },
              { jobNo: { contains: q, mode: "insensitive" } },
              { mblNo: { contains: q, mode: "insensitive" } },
              { hblNo: { contains: q, mode: "insensitive" } },
              { containers: { some: { containerNo: { contains: q, mode: "insensitive" } } } },
            ],
          },
          include: { clientOrg: true, pol: true, pod: true },
          take: 25,
        })
      : [];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Track-Trace</h1>
      <form className="mb-6 flex max-w-xl gap-2">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Enquiry / Shipment / Job / MBL / HBL / Container No."
          className="flex-1"
        />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Search
        </button>
      </form>

      {q && (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-1 text-text-dim">
              <tr>
                <th className="px-3 py-2 font-medium">Reference</th>
                <th className="px-3 py-2 font-medium">Client</th>
                <th className="px-3 py-2 font-medium">POL → POD</th>
                <th className="px-3 py-2 font-medium">Operational Status</th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-text-faint">
                    No matches.
                  </td>
                </tr>
              )}
              {results.map((b) => (
                <tr key={b.id} className="border-t border-border-soft hover:bg-bg-1">
                  <td className="px-3 py-2">
                    <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                      {b.jobNo ?? b.shipmentNo ?? b.enquiryNo}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-text">{b.clientOrg.name}</td>
                  <td className="px-3 py-2 text-text-dim">
                    {b.pol?.code ?? "—"} → {b.pod?.code ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-text-dim">{b.operationalStatus ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
