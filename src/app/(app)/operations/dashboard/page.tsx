import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function OperationDashboardPage() {
  const session = await getSession();
  if (!session) return null;

  const jobs = await prisma.booking.findMany({
    where: { companyId: session.companyId, jobNo: { not: null } },
    select: { operationalStatus: true },
  });

  const counts = new Map<string, number>();
  for (const j of jobs) {
    const key = j.operationalStatus ?? "UNSET";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const rows = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Operation Dashboard</h1>
      <p className="mb-4 text-sm text-text-dim">Open jobs by operational status ({jobs.length} total).</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {rows.length === 0 && <p className="text-text-faint">No jobs yet.</p>}
        {rows.map(([status, count]) => (
          <div key={status} className="rounded-lg border border-border bg-bg-1 p-4">
            <div className="text-2xl font-semibold text-text">{count}</div>
            <div className="text-sm text-text-dim">{status.replaceAll("_", " ")}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
