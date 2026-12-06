import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function EnquiriesListPage() {
  const session = await getSession();
  if (!session) return null;

  const bookings = await prisma.booking.findMany({
    where: { companyId: session.companyId },
    include: { clientOrg: true },
    orderBy: { enquiryDate: "desc" },
  });

  const rows: SearchableRow[] = bookings.map((b) => ({
    key: b.id,
    search: [b.enquiryNo, b.clientOrg.name, b.department, b.enquiryStatus, b.shipmentNo, b.jobNo]
      .filter(Boolean)
      .join(" "),
    cells: {
      enquiryNo: (
        <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
          {b.enquiryNo}
        </Link>
      ),
      client: b.clientOrg.name,
      department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
      status: <span className="text-text-dim">{b.enquiryStatus}</span>,
      shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
      jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
    },
  }));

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

      <SearchableTable
        columns={[
          { key: "enquiryNo", label: "Enquiry No" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "status", label: "Status" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "jobNo", label: "Job No" },
        ]}
        rows={rows}
        emptyMessage="No enquiries yet."
        searchPlaceholder="Search by enquiry no, client, department, status…"
      />
    </div>
  );
}
