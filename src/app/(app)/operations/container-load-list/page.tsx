import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function ContainerLoadListPage() {
  const session = await getSession();
  if (!session) return null;

  const activities = await prisma.containerActivity.findMany({
    where: {
      activityType: "EXPORT_CONTAINER_LOADING",
      bookingContainer: { booking: { companyId: session.companyId } },
    },
    include: {
      bookingContainer: {
        include: {
          containerType: true,
          booking: { include: { clientOrg: true, vessel: true, voyage: true } },
        },
      },
    },
    orderBy: { activityDate: "desc" },
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Load List</h1>
      <p className="mb-4 text-sm text-text-dim">Containers loaded onto a vessel, most recent first.</p>

      <SearchableTable
        columns={[
          { key: "ref", label: "Job / Shipment No" },
          { key: "client", label: "Client" },
          { key: "containerNo", label: "Container No" },
          { key: "type", label: "Type" },
          { key: "vesselVoyage", label: "Vessel / Voyage" },
          { key: "terminal", label: "Terminal" },
          { key: "loadedDate", label: "Loaded Date" },
        ]}
        rows={activities.map((a): SearchableRow => {
          const c = a.bookingContainer;
          const b = c.booking;
          const refNo = b.jobNo ?? b.shipmentNo ?? b.enquiryNo;
          const vesselVoyage = `${b.vessel ? b.vessel.name : "—"} ${b.voyage ? `/ ${b.voyage.voyageNo}` : ""}`.trim();
          return {
            key: a.id,
            search: [refNo, b.clientOrg.name, c.containerNo, c.containerType?.isoCode, vesselVoyage, a.terminal]
              .filter(Boolean)
              .join(" "),
            cells: {
              ref: (
                <Link href={`/operations/containers/${c.id}`} className="text-accent hover:underline">
                  {refNo}
                </Link>
              ),
              client: b.clientOrg.name,
              containerNo: <span className="text-text-dim">{c.containerNo ?? "—"}</span>,
              type: <span className="text-text-dim">{c.containerType?.isoCode ?? "—"}</span>,
              vesselVoyage: <span className="text-text-dim">{vesselVoyage}</span>,
              terminal: <span className="text-text-dim">{a.terminal ?? "—"}</span>,
              loadedDate: <span className="text-text-dim">{a.activityDate.toLocaleDateString()}</span>,
            },
          };
        })}
        emptyMessage="No container loading activity logged yet."
        searchPlaceholder="Search by job/shipment no, client, container no, vessel…"
      />
    </div>
  );
}
