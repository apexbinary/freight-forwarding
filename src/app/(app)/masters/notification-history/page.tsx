import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

// Proxy for the source app's "WhatsApp SMS History" master — our NotificationLog
// only models WHATSAPP/EMAIL channels (no SMS gateway was ever observed during
// analysis), so this lists whatever channels we actually support.
export default async function NotificationHistoryPage() {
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
      <h1 className="mb-1 text-lg font-semibold text-text">Notification History</h1>
      <p className="mb-4 text-sm text-text-dim">
        To view and maintain WhatsApp and Email notification history. No real provider is configured in this
        clone — every row is stubbed.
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
        searchPlaceholder="Search by channel, recipient, message, status…"
      />
    </div>
  );
}
