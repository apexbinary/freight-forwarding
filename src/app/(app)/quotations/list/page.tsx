import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function QuotationsListPage() {
  const session = await getSession();
  if (!session) return null;

  const quotations = await prisma.quotation.findMany({
    where: { companyId: session.companyId },
    include: { booking: { include: { clientOrg: true } } },
    orderBy: { quoteDate: "desc" },
  });

  const rows: SearchableRow[] = quotations.map((q) => ({
    key: q.id,
    search: [q.quoteNo, q.booking.clientOrg.name, q.booking.enquiryNo, q.status].filter(Boolean).join(" "),
    cells: {
      quoteNo: (
        <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
          {q.quoteNo}
        </Link>
      ),
      client: q.booking.clientOrg.name,
      enquiryNo: <span className="text-text-dim">{q.booking.enquiryNo}</span>,
      status: <span className="text-text-dim">{q.status}</span>,
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Quotations</h1>
      <SearchableTable
        columns={[
          { key: "quoteNo", label: "Quote No" },
          { key: "client", label: "Client" },
          { key: "enquiryNo", label: "Enquiry No" },
          { key: "status", label: "Status" },
        ]}
        rows={rows}
        emptyMessage="No quotations yet."
        searchPlaceholder="Search by quote no, client, enquiry no, status…"
      />
    </div>
  );
}
