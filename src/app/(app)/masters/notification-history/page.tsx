import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { NotificationChannel, Prisma } from "@/generated/prisma/client";

// Proxy for the source app's "WhatsApp SMS History" master — our NotificationLog
// only models WHATSAPP/EMAIL channels (no SMS gateway was ever observed during
// analysis), so this lists whatever channels we actually support.
export default async function NotificationHistoryPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) notFound();

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const channel = param(sp, "channel");
  const entityType = param(sp, "entityType");

  const where: Prisma.NotificationLogWhereInput = {
    companyId: session.companyId,
    createdAt: { gte: from, lte: to },
    ...(channel ? { channel: channel as NotificationChannel } : {}),
    ...(entityType ? { entityType: { contains: entityType, mode: "insensitive" } } : {}),
  };

  const rows = await prisma.notificationLog.findMany({
    where,
    include: { sentBy: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    {
      type: "select",
      name: "channel",
      label: "Channel",
      options: ["WHATSAPP", "EMAIL"].map((c) => ({ value: c, label: c })),
    },
    { type: "text", name: "entityType", label: "Entity Type" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Notification History</h1>
      <p className="mb-4 text-sm text-text-dim">
        To view and maintain WhatsApp and Email notification history. No real provider is configured in this
        clone — every row is stubbed.
      </p>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), channel, entityType }}
      />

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
        emptyMessage="No notifications in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
