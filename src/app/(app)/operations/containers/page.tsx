import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function OperationsContainersPage() {
  const session = await getSession();
  if (!session) return null;

  const containers = await prisma.bookingContainer.findMany({
    where: { booking: { companyId: session.companyId } },
    include: {
      booking: { include: { clientOrg: true } },
      containerType: true,
      activities: { orderBy: { activityDate: "desc" }, take: 1 },
    },
    orderBy: { id: "desc" },
  });

  const rows: SearchableRow[] = containers.map((c) => {
    const refNo = c.booking.jobNo ?? c.booking.shipmentNo ?? c.booking.enquiryNo;
    const latest = c.activities[0]
      ? `${c.activities[0].activityType.replaceAll("_", " ")} — ${c.activities[0].activityDate.toLocaleDateString()}`
      : "—";
    return {
      key: c.id,
      search: [refNo, c.booking.clientOrg.name, c.containerNo, c.containerType?.isoCode, latest]
        .filter(Boolean)
        .join(" "),
      cells: {
        ref: (
          <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
            {refNo}
          </Link>
        ),
        client: c.booking.clientOrg.name,
        containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
        type: <span className="text-text-dim">{c.containerType?.isoCode ?? "—"}</span>,
        pcs: <span className="text-text-dim">{c.pcs ?? "—"}</span>,
        latest: <span className="text-text-dim">{latest}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Container Operations</h1>
      <SearchableTable
        columns={[
          { key: "ref", label: "Job / Shipment No" },
          { key: "client", label: "Client" },
          { key: "containerNo", label: "Container No" },
          { key: "type", label: "Type" },
          { key: "pcs", label: "Pcs" },
          { key: "latest", label: "Latest Activity" },
        ]}
        rows={rows}
        emptyMessage="No containers yet."
        searchPlaceholder="Search by job/shipment no, client, container no…"
      />
    </div>
  );
}
