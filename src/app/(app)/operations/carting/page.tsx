import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function CartingListPage() {
  const session = await getSession();
  if (!session) return null;

  const activities = await prisma.containerActivity.findMany({
    where: { activityType: "CARTING", bookingContainer: { booking: { companyId: session.companyId } } },
    include: {
      bookingContainer: { include: { booking: { include: { clientOrg: true, pod: true } }, containerType: true } },
    },
    orderBy: { activityDate: "desc" },
  });

  const rows: SearchableRow[] = activities.map((a) => {
    const c = a.bookingContainer;
    const b = c.booking;
    const refNo = b.jobNo ?? b.shipmentNo ?? b.enquiryNo;
    const podLabel = b.pod ? `${b.pod.code} — ${b.pod.name}` : "—";
    return {
      key: a.id,
      search: [refNo, b.clientOrg.name, c.containerNo, podLabel, a.terminal, a.remarks].filter(Boolean).join(" "),
      cells: {
        ref: (
          <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
            {refNo}
          </Link>
        ),
        client: b.clientOrg.name,
        containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
        pod: <span className="text-text-dim">{podLabel}</span>,
        terminal: <span className="text-text-dim">{a.terminal ?? "—"}</span>,
        date: <span className="text-text-dim">{a.activityDate.toLocaleDateString()}</span>,
        remarks: <span className="text-text-dim">{a.remarks ?? "—"}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Carting</h1>
      <p className="mb-4 text-sm text-text-dim">Cargo/container movements by truck to and from the port or CFS.</p>

      <SearchableTable
        columns={[
          { key: "ref", label: "Job / Shipment No" },
          { key: "client", label: "Client" },
          { key: "containerNo", label: "Container No" },
          { key: "pod", label: "POD" },
          { key: "terminal", label: "Terminal / CFS" },
          { key: "date", label: "Date" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={rows}
        emptyMessage="No carting activity logged yet."
        searchPlaceholder="Search by job/shipment no, client, container no, terminal…"
      />
    </div>
  );
}
