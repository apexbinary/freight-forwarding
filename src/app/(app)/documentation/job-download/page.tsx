import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { transferJobBranch } from "../actions";

// 04-reference-field-inventory.md D12 "Job Download" — simplified to
// branch-to-branch transfer only; the reference app's company-to-company
// transfer has no practical meaning in this single-company-per-clone
// architecture, so it's dropped rather than faked.
export default async function JobDownloadPage({
  searchParams,
}: {
  searchParams: Promise<{ jobNo?: string }>;
}) {
  const session = await getSession();
  if (!session) return null;

  const { jobNo } = await searchParams;

  const [booking, branches] = await Promise.all([
    jobNo ? prisma.booking.findFirst({ where: { companyId: session.companyId, jobNo }, include: { branch: true, clientOrg: true } }) : Promise.resolve(null),
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Job Download</h1>
      <p className="mb-4 text-sm text-text-dim">
        Transfer a job from one branch to another. (Company-to-company transfer isn&apos;t modeled in this
        single-company clone.)
      </p>

      <form className="mb-6 flex max-w-xl gap-2">
        <input name="jobNo" defaultValue={jobNo ?? ""} placeholder="Job No." required className="flex-1" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Find
        </button>
      </form>

      {jobNo && !booking && <p className="text-sm text-text-faint">No job found for &quot;{jobNo}&quot;.</p>}

      {booking && (
        <div className="max-w-xl rounded-lg border border-border p-4">
          <p className="mb-3 text-sm text-text">
            {booking.jobNo} — {booking.clientOrg.name} — currently at <span className="font-medium">{booking.branch.name}</span>
          </p>
          <form action={transferJobBranch.bind(null, booking.id)} className="flex gap-2">
            <select name="branchId" required defaultValue="" className="flex-1">
              <option value="" disabled>
                Destination branch…
              </option>
              {branches.filter((b) => b.id !== booking.branchId).map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
              Transfer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
