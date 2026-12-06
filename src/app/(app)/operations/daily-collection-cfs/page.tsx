import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function DailyCollectionCfsPage() {
  const session = await getSession();
  if (!session) return null;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const activities = await prisma.containerActivity.findMany({
    where: {
      activityDate: { gte: startOfDay, lte: endOfDay },
      terminal: { not: null },
      bookingContainer: { booking: { companyId: session.companyId } },
    },
    include: {
      bookingContainer: { include: { booking: { include: { clientOrg: true } } } },
    },
    orderBy: { terminal: "asc" },
  });

  const rows: SearchableRow[] = activities.map((a) => {
    const c = a.bookingContainer;
    const b = c.booking;
    const refNo = b.jobNo ?? b.shipmentNo ?? b.enquiryNo;
    const terminal = a.terminal ?? "Unspecified";
    const activity = a.activityType.replaceAll("_", " ");
    return {
      key: a.id,
      search: [refNo, b.clientOrg.name, c.containerNo, terminal, activity].filter(Boolean).join(" "),
      cells: {
        ref: (
          <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
            {refNo}
          </Link>
        ),
        client: b.clientOrg.name,
        containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
        terminal: <span className="text-text-dim">{terminal}</span>,
        activity: <span className="text-text-dim">{activity}</span>,
      },
    };
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Daily Collection Report - CFS</h1>
      <p className="mb-4 text-sm text-text-dim">
        Today&apos;s container activity at each CFS/terminal ({startOfDay.toLocaleDateString()}).
      </p>

      <SearchableTable
        columns={[
          { key: "ref", label: "Job / Shipment No" },
          { key: "client", label: "Client" },
          { key: "containerNo", label: "Container No" },
          { key: "terminal", label: "Terminal" },
          { key: "activity", label: "Activity" },
        ]}
        rows={rows}
        emptyMessage="No activity logged today."
        searchPlaceholder="Search by job/shipment no, client, container no, terminal…"
      />
    </div>
  );
}
