import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { VendorQuoteAnalyzerForm } from "@/components/quotations/VendorQuoteAnalyzerForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { createAiExtractionJob } from "../../documentation/ai-extraction/actions";

// 04-reference-field-inventory.md Q4 "Vendor Quotation Analyzer (AI) List"
// — an N-file vendor-quote comparison, same shape as the generic AI
// extraction engine's N_FILE_COMPARE, kept as its own AiExtractionKind
// (VENDOR_QUOTE_COMPARE) so this list only shows these jobs.
export default async function VendorQuotationAnalyzerPage() {
  const session = await getSession();
  if (!session) return null;

  const [jobs, bookings] = await Promise.all([
    prisma.aiExtractionJob.findMany({
      where: { companyId: session.companyId, kind: "VENDOR_QUOTE_COMPARE" },
      include: { booking: true, files: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({ where: { companyId: session.companyId }, orderBy: { enquiryDate: "desc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Vendor Quotation Analyzer (AI)</h1>
      <p className="mb-4 text-sm text-text-dim">
        No LLM provider is configured in this environment — uploads are stored as attachments and extracted fields
        are filled in manually, not by a real AI call.
      </p>

      <VendorQuoteAnalyzerForm
        action={createAiExtractionJob}
        bookings={bookings.map((b) => ({ value: b.id, label: b.jobNo ?? b.shipmentNo ?? b.enquiryNo }))}
      />

      <SearchableTable
        columns={[
          { key: "booking", label: "Booking" },
          { key: "files", label: "Vendor Quotes" },
          { key: "created", label: "Created" },
        ]}
        rows={jobs.map((j): SearchableRow => {
          const bookingLabel = j.booking?.jobNo ?? j.booking?.shipmentNo ?? j.booking?.enquiryNo ?? "—";
          return {
            key: j.id,
            search: [bookingLabel].filter(Boolean).join(" "),
            cells: {
              booking: (
                <Link href={`/documentation/ai-extraction/${j.id}`} className="text-accent hover:underline">
                  {bookingLabel}
                </Link>
              ),
              files: <span className="text-text-dim">{j.files.length}</span>,
              created: <span className="text-text-dim">{j.createdAt.toLocaleString()}</span>,
            },
          };
        })}
        emptyMessage="No vendor quotation analyses yet."
        searchPlaceholder="Search by booking no…"
      />
    </div>
  );
}
