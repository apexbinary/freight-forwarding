import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { VisitingCardForm } from "@/components/sales/VisitingCardForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { createAiExtractionJob } from "../../documentation/ai-extraction/actions";

// 04-reference-field-inventory.md "Visiting Card Data Extractor (AI) tile"
// — scans a business-card image and auto-saves extracted contact info
// against an Organization. Same single-file+provider upload shape as the
// generic AI extraction engine's SINGLE_FILE, kept as its own
// AiExtractionKind (VISITING_CARD) since it's scoped to an Organization
// instead of a Booking.
export default async function VisitingCardExtractorPage() {
  const session = await getSession();
  if (!session) return null;

  const [jobs, organizations] = await Promise.all([
    prisma.aiExtractionJob.findMany({
      where: { companyId: session.companyId, kind: "VISITING_CARD" },
      include: { organization: true, files: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Visiting Card Data Extractor (AI)</h1>
      <p className="mb-4 text-sm text-text-dim">
        No LLM provider is configured in this environment — the scanned image is stored as an attachment and the
        extracted contact fields are filled in manually, then saved to the organization&apos;s Contacts.
      </p>

      <VisitingCardForm
        action={createAiExtractionJob}
        organizations={organizations.map((o) => ({ value: o.id, label: o.name }))}
      />

      <SearchableTable
        columns={[
          { key: "organization", label: "Organization" },
          { key: "provider", label: "Provider" },
          { key: "created", label: "Created" },
        ]}
        rows={jobs.map((j): SearchableRow => ({
          key: j.id,
          search: [j.organization?.name].filter(Boolean).join(" "),
          cells: {
            organization: (
              <Link href={`/documentation/ai-extraction/${j.id}`} className="text-accent hover:underline">
                {j.organization?.name ?? "—"}
              </Link>
            ),
            provider: <span className="text-text-dim">{j.provider ?? "—"}</span>,
            created: <span className="text-text-dim">{j.createdAt.toLocaleString()}</span>,
          },
        }))}
        emptyMessage="No visiting cards scanned yet."
        searchPlaceholder="Search by organization…"
      />
    </div>
  );
}
