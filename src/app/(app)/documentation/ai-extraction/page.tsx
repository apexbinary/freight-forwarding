import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AiExtractionForm } from "@/components/documentation/AiExtractionForm";
import { createAiExtractionJob } from "./actions";

export default async function AiExtractionPage() {
  const session = await getSession();
  if (!session) return null;

  const [jobs, bookings] = await Promise.all([
    prisma.aiExtractionJob.findMany({
      where: { companyId: session.companyId },
      include: { booking: true, files: true },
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
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Booking</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Provider</th>
              <th className="px-3 py-2 font-medium">Files</th>
              <th className="px-3 py-2 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-text-faint">
                  No extraction jobs yet.
                </td>
              </tr>
            )}
            {jobs.map((j) => (
              <tr key={j.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/documentation/ai-extraction/${j.id}`} className="text-accent hover:underline">
                    {j.booking.jobNo ?? j.booking.shipmentNo ?? j.booking.enquiryNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text-dim">{j.kind.replaceAll("_", " ")}</td>
                <td className="px-3 py-2 text-text-dim">{j.provider ?? "—"}</td>
                <td className="px-3 py-2 text-text-dim">{j.files.length}</td>
                <td className="px-3 py-2 text-text-dim">{j.createdAt.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
