import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";

// Confirmed role-gated/empty for every login tried against fresacloud.com —
// "To maintain custom report alignment and column details here" — kept as
// an honest empty placeholder rather than inventing a report-layout editor
// nothing in this clone's data model actually drives.
export default async function CustomReportMasterPage() {
  const session = await getSession();
  if (!session) notFound();

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Custom Report Master</h1>
      <p className="mb-4 text-sm text-text-dim">To maintain custom report alignment and column details here.</p>

      <div className="rounded-md border border-border-soft bg-bg-1 p-6 text-sm text-text-faint">
        No custom report layouts are configured. In the reference app this screen is role-gated to an admin-tier
        account and was never observed with data — this clone mirrors that empty state rather than inventing one.
      </div>
    </div>
  );
}
