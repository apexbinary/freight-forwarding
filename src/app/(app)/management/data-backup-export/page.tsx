import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BackupExportForm } from "@/components/management/BackupExportForm";
import { requestBackup } from "../actions";

const TOTAL_CATEGORIES = 21;

// 04-reference-field-inventory.md M2 "Data Backup Export" — 21 checkboxes
// across 3 groups, status cards, rules, and Request Backup. Stubbed: no
// real export file is ever produced, same pattern as EDI/WhatsApp.
export default async function DataBackupExportPage() {
  const session = await getSession();
  if (!session) return null;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [history, todayCount] = await Promise.all([
    prisma.backupRequest.findMany({
      where: { companyId: session.companyId },
      include: { requestedBy: true },
      orderBy: { requestedAt: "desc" },
      take: 25,
    }),
    prisma.backupRequest.count({ where: { companyId: session.companyId, requestedAt: { gte: startOfDay } } }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Data Backup &amp; Export</h1>
      <p className="mb-4 text-sm text-text-dim">
        No backup service is actually wired up in this environment — a request here is logged, not run. Files would
        never become ready for download.
      </p>

      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border-soft bg-bg-1 p-3">
          <div className="text-xs text-text-faint">Service Status</div>
          <div className="text-sm font-medium text-text">Backup Service Active</div>
        </div>
        <div className="rounded-lg border border-border-soft bg-bg-1 p-3">
          <div className="text-xs text-text-faint">Categories</div>
          <div className="text-sm font-medium text-text">{TOTAL_CATEGORIES} backup categories</div>
        </div>
        <div className="rounded-lg border border-border-soft bg-bg-1 p-3">
          <div className="text-xs text-text-faint">Ready to Download</div>
          <div className="text-sm font-medium text-text">0 ready to download</div>
        </div>
        <div className="rounded-lg border border-border-soft bg-bg-1 p-3">
          <div className="text-xs text-text-faint">Daily Limit</div>
          <div className="text-sm font-medium text-text">{todayCount} of 1 requests used</div>
        </div>
      </div>

      <div className="mb-4 rounded-lg border border-border-soft bg-bg-1 p-3 text-sm text-text-dim">
        <div className="mb-1 text-xs font-semibold uppercase text-text-faint">Rules</div>
        <ul className="list-inside list-disc">
          <li>One request per day.</li>
          <li>Files ready by 5:00 AM the next day.</li>
          <li>Links valid for 48 hours.</li>
        </ul>
      </div>

      <BackupExportForm action={requestBackup} />

      <h2 className="mb-2 text-sm font-semibold text-text">Backup Request History</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-text-faint">
              <th className="py-1 pr-4">Requested On</th>
              <th className="py-1 pr-4">Requested By</th>
              <th className="py-1 pr-4">Categories</th>
              <th className="py-1 pr-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 && (
              <tr>
                <td colSpan={4} className="py-2 text-text-faint">
                  No backup requests yet.
                </td>
              </tr>
            )}
            {history.map((h) => (
              <tr key={h.id} className="border-t border-border-soft">
                <td className="py-1 pr-4 text-text-dim">{h.requestedAt.toLocaleString()}</td>
                <td className="py-1 pr-4 text-text-dim">{h.requestedBy.displayName}</td>
                <td className="py-1 pr-4 text-text-dim">{h.categories.join(", ")}</td>
                <td className="py-1 pr-4 text-text-dim">{h.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
