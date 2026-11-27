import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { updateExtractionNotes } from "../actions";

export default async function AiExtractionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) notFound();

  const job = await prisma.aiExtractionJob.findFirst({
    where: { id, companyId: session.companyId },
    include: { booking: true, files: { include: { attachment: true }, orderBy: { slot: "asc" } } },
  });
  if (!job) notFound();

  const boundUpdateNotes = updateExtractionNotes.bind(null, job.id);

  return (
    <div>
      <DetailHeader
        title={`${job.kind.replaceAll("_", " ")} — ${job.booking.jobNo ?? job.booking.shipmentNo ?? job.booking.enquiryNo}`}
        subtitle={job.provider ?? undefined}
        backHref="/documentation/ai-extraction"
      />

      <div className="max-w-2xl space-y-4">
        <div>
          <Link href={`/bookings/${job.booking.id}`} className="text-sm text-accent hover:underline">
            View booking
          </Link>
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
      </div>
    </div>
  );
}
