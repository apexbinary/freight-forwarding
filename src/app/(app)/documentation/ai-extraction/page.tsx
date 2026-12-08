import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AiExtractionForm } from "@/components/documentation/AiExtractionForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { createAiExtractionJob } from "./actions";

export default async function AiExtractionPage() {
  const session = await getSession();
  if (!session) return null;

  const [jobs, bookings] = await Promise.all([
    prisma.aiExtractionJob.findMany({
      where: {
        companyId: session.companyId,
        kind: { in: ["SINGLE_FILE", "TWO_FILE_COMPARE", "N_FILE_COMPARE"] },
      },
      include: { booking: true, organization: true, files: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({ where: { companyId: session.companyId }, orderBy: { enquiryDate: "desc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">AI Document Extraction</h1>
      <p className="mb-4 text-sm text-text-dim">
        No LLM provider is configured in this environment — uploads are stored as attachments and extracted fields
        are filled in manually, not by a real AI call.
      </p>
      <AiExtractionForm
        action={createAiExtractionJob}
        bookings={bookings.map((b) => ({ value: b.id, label: b.jobNo ?? b.shipmentNo ?? b.enquiryNo }))}
      />
      <SearchableTable
        columns={[
          { key: "booking", label: "Booking" },
          { key: "kind", label: "Type" },
          { key: "provider", label: "Provider" },
          { key: "files", label: "Files" },
          { key: "created", label: "Created" },
        ]}
        rows={jobs.map((j): SearchableRow => {
          const bookingLabel = j.booking?.jobNo ?? j.booking?.shipmentNo ?? j.booking?.enquiryNo ?? j.organization?.name ?? "—";
          return {
            key: j.id,
            search: [bookingLabel, j.kind, j.provider].filter(Boolean).join(" "),
            cells: {
              booking: (
                <Link href={`/documentation/ai-extraction/${j.id}`} className="text-accent hover:underline">
                  {bookingLabel}
                </Link>
              ),
              kind: <span className="text-text-dim">{j.kind.replaceAll("_", " ")}</span>,
              provider: <span className="text-text-dim">{j.provider ?? "—"}</span>,
              files: <span className="text-text-dim">{j.files.length}</span>,
              created: <span className="text-text-dim">{j.createdAt.toLocaleString()}</span>,
            },
          };
        })}
        emptyMessage="No extraction jobs yet."
        searchPlaceholder="Search by booking no, type, provider…"
      />
    </div>
  );
}
