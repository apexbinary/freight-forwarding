import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

// Fresa's "Notifications" master ("internal communication between the team
// members") was empty/columnless for every login tried live — distinct in
// purpose from, but backed by the same underlying log table as, the
// WhatsApp SMS History tile already built. This clone doesn't model a
// separate "internal" channel, so it's the same NotificationLog rows,
// shown here without the channel filter (that's WhatsApp SMS History's job).
export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) notFound();

  const rows = await prisma.notificationLog.findMany({
    where: { companyId: session.companyId },
    include: { sentBy: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Notifications</h1>
      <p className="mb-4 text-sm text-text-dim">
        To maintain notification messages such as internal communication between the team members. This clone
        doesn&apos;t model a separate internal-notification channel, so this lists the same log as WhatsApp SMS
        History.
      </p>

      <SearchableTable
        columns={[
          { key: "channel", label: "Channel" },
          { key: "recipient", label: "Recipient" },
          { key: "message", label: "Message" },
          { key: "entity", label: "Entity" },
          { key: "status", label: "Status" },
          { key: "sentBy", label: "Sent By" },
          { key: "date", label: "Date" },
        ]}
        rows={rows.map((n): SearchableRow => {
          const entity = `${n.entityType} · ${n.entityId.slice(0, 8)}`;
          return {
            key: n.id,
            search: [n.channel, n.recipient, n.message, entity, n.status, n.sentBy.displayName].join(" "),
            cells: {
              channel: n.channel,
              recipient: <span className="text-text-dim">{n.recipient}</span>,
              message: n.message,
              entity: <span className="text-text-dim">{entity}</span>,
              status: <span className="text-text-dim">{n.status}</span>,
              sentBy: <span className="text-text-dim">{n.sentBy.displayName}</span>,
              date: <span className="text-text-dim">{n.createdAt.toLocaleString()}</span>,
            },
          };
        })}
        emptyMessage="No notifications yet."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
