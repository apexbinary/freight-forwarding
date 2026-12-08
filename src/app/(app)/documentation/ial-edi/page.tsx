import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateEdi } from "../../bookings/actions";

// 04-reference-field-inventory.md D11 "IAL EDI Job List" — a single required
// Job No. field, not a list screen (the India ICEGATE EDI for one job).
export default async function IalEdiPage({
  searchParams,
}: {
  searchParams: Promise<{ jobNo?: string }>;
}) {
  const session = await getSession();
  if (!session) return null;

  const { jobNo } = await searchParams;

  const [ediFormat, booking] = await Promise.all([
    prisma.ediFormat.findFirst({ where: { companyId: session.companyId, code: "IAL_INDIA" } }),
    jobNo ? prisma.booking.findFirst({ where: { companyId: session.companyId, jobNo } }) : Promise.resolve(null),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">IAL EDI Job List</h1>
      <p className="mb-4 text-sm text-text-dim">India ICEGATE EDI format, for one job at a time.</p>

      <form className="mb-6 flex max-w-xl gap-2">
        <input name="jobNo" defaultValue={jobNo ?? ""} placeholder="Job No. *" required className="flex-1" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Submit
        </button>
      </form>

      {jobNo && !booking && <p className="text-sm text-text-faint">No job found for &quot;{jobNo}&quot;.</p>}

      {booking && ediFormat && (
        <div className="max-w-xl rounded-lg border border-border p-4">
          <p className="mb-3 text-sm text-text">
            <Link href={`/bookings/${booking.id}`} className="text-accent hover:underline">
              {booking.jobNo}
            </Link>{" "}
            — {booking.department.replaceAll("_", " ")}
          </p>
          <form action={generateEdi.bind(null, booking.id)}>
            <input type="hidden" name="ediFormatId" value={ediFormat.id} />
            <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
              Generate IAL EDI
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
