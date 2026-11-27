import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function QuotationsListPage() {
  const session = await getSession();
  if (!session) return null;

  const quotations = await prisma.quotation.findMany({
    where: { companyId: session.companyId },
    include: { booking: { include: { clientOrg: true } } },
    orderBy: { quoteDate: "desc" },
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Quotations</h1>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Quote No</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Enquiry No</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {quotations.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-text-faint">
                  No quotations yet.
                </td>
              </tr>
            )}
            {quotations.map((q) => (
              <tr key={q.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
                    {q.quoteNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text">{q.booking.clientOrg.name}</td>
                <td className="px-3 py-2 text-text-dim">{q.booking.enquiryNo}</td>
                <td className="px-3 py-2 text-text-dim">{q.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
