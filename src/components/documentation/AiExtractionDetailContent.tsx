import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { updateExtractionNotes } from "@/app/(app)/documentation/ai-extraction/actions";
import { addOrganizationContact } from "@/app/(app)/masters/organizations/actions";

export async function AiExtractionDetailContent({ id, showBackLink = true }: { id: string; showBackLink?: boolean }) {
  const session = await getSession();
  if (!session) notFound();

  const job = await prisma.aiExtractionJob.findFirst({
    where: { id, companyId: session.companyId },
    include: {
      booking: true,
      organization: true,
      files: { include: { attachment: true }, orderBy: { slot: "asc" } },
    },
  });
  if (!job) notFound();

  const boundUpdateNotes = updateExtractionNotes.bind(null, job.id);

  const entityLabel = job.booking
    ? job.booking.jobNo ?? job.booking.shipmentNo ?? job.booking.enquiryNo
    : job.organization?.name ?? "—";

  const backHref =
    job.kind === "VENDOR_QUOTE_COMPARE"
      ? "/quotations/vendor-quotation-analyzer"
      : job.kind === "VISITING_CARD"
        ? "/sales/visiting-card-extractor"
        : "/documentation/ai-extraction";

  return (
    <div>
      <DetailHeader
        title={`${job.kind.replaceAll("_", " ")} — ${entityLabel}`}
        subtitle={job.provider ?? undefined}
        backHref={backHref}
        showBackLink={showBackLink}
      />

      <div className="max-w-2xl space-y-4">
        <div>
          {job.booking ? (
            <Link href={`/bookings/${job.booking.id}`} className="text-sm text-accent hover:underline">
              View booking
            </Link>
          ) : job.organization ? (
            <Link href={`/masters/organizations/${job.organization.id}`} className="text-sm text-accent hover:underline">
              View organization
            </Link>
          ) : null}
        </div>

        {job.query && (
          <div>
            <div className="text-xs text-text-faint">Comparison Query</div>
            <div className="text-sm text-text">{job.query}</div>
          </div>
        )}

        <div>
          <div className="mb-1 text-xs font-semibold uppercase text-text-faint">Uploaded Files</div>
          <ul className="space-y-1 text-sm">
            {job.files.map((f) => (
              <li key={f.id}>
                <a
                  href={f.attachment.fileUrl ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent hover:underline"
                >
                  {f.attachment.fileName}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="mb-1 text-xs font-semibold uppercase text-text-faint">
            Extracted Fields (manual entry — no AI provider configured)
          </div>
          <form action={boundUpdateNotes} className="flex flex-col gap-2">
            <textarea
              name="manualNotes"
              rows={8}
              defaultValue={job.manualNotes ?? ""}
              className="w-full rounded-md border border-border bg-bg-2 p-2 text-sm text-text"
            />
            <button type="submit" className="w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
              Save
            </button>
          </form>
        </div>

        {job.kind === "VISITING_CARD" && job.organization && (
          <div>
            <div className="mb-1 text-xs font-semibold uppercase text-text-faint">
              Save Extracted Contact to Organization
            </div>
            <form
              action={addOrganizationContact.bind(null, job.organization.id)}
              className="grid grid-cols-2 gap-2 text-sm"
            >
              <input name="name" placeholder="Name *" required />
              <input name="designation" placeholder="Designation" />
              <input name="phone" placeholder="Phone" />
              <input name="mobile" placeholder="Mobile" />
              <input name="email" placeholder="Email" className="col-span-2" />
              <button type="submit" className="col-span-2 w-fit rounded-md bg-accent px-3 py-1.5 text-sm text-white">
                Save to Organization Contacts
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
