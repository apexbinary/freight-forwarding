import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Channel</th>
              <th className="px-3 py-2 font-medium">Recipient</th>
              <th className="px-3 py-2 font-medium">Message</th>
              <th className="px-3 py-2 font-medium">Entity</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Sent By</th>
              <th className="px-3 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-text-faint">
                  No notifications yet.
                </td>
              </tr>
            )}
            {rows.map((n) => (
              <tr key={n.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">{n.channel}</td>
                <td className="px-3 py-2 text-text-dim">{n.recipient}</td>
                <td className="px-3 py-2 text-text">{n.message}</td>
                <td className="px-3 py-2 text-text-dim">
                  {n.entityType} · {n.entityId.slice(0, 8)}
                </td>
                <td className="px-3 py-2 text-text-dim">{n.status}</td>
                <td className="px-3 py-2 text-text-dim">{n.sentBy.displayName}</td>
                <td className="px-3 py-2 text-text-dim">{n.createdAt.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
