import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EnquiriesListPage() {
  const session = await getSession();
  if (!session) return null;

  const bookings = await prisma.booking.findMany({
    where: { companyId: session.companyId },
    include: { clientOrg: true },
    orderBy: { enquiryDate: "desc" },
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Enquiry Sheet</h1>
        <Link
          href="/customer-service/enquiries/new"
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
        >
          Create
        </Link>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Enquiry No</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Department</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Shipment No</th>
              <th className="px-3 py-2 font-medium">Job No</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-text-faint">
                  No enquiries yet.
                </td>
              </tr>
            )}
            {bookings.map((b) => (
              <tr key={b.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.enquiryNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text">{b.clientOrg.name}</td>
                <td className="px-3 py-2 text-text-dim">{b.department.replaceAll("_", " ")}</td>
                <td className="px-3 py-2 text-text-dim">{b.enquiryStatus}</td>
                <td className="px-3 py-2 text-text-dim">{b.shipmentNo ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{b.jobNo ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
