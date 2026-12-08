import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { generateEdi } from "../../bookings/actions";
import type { Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md D5 "CGM EDI Vessel List" — no date range on
// the reference screen (grouped by vessel/voyage, not a date-scoped list),
// same showDateRange={false} family as Payables/Pending-Cargo elsewhere.
export default async function CgmEdiPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const vesselName = param(sp, "vesselName");
  const voyageNo = param(sp, "voyageNo");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");

  const [locations, ediFormat] = await Promise.all([
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.ediFormat.findFirst({ where: { companyId: session.companyId, code: "CGM" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    department: { in: ["SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "LCL_EXPORT", "LCL_IMPORT"] },
    vesselId: { not: null },
    ...(vesselName ? { vessel: { name: { contains: vesselName, mode: "insensitive" } } } : {}),
    ...(voyageNo ? { voyage: { voyageNo: { contains: voyageNo, mode: "insensitive" } } } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { vessel: true, voyage: true, pol: true, pod: true, ediExports: { where: { ediFormatId: ediFormat?.id } } },
    orderBy: { etd: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "text", name: "vesselName", label: "Vessel Name" },
    { type: "text", name: "voyageNo", label: "Voyage" },
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">CGM EDI Vessel List</h1>
      <p className="mb-4 text-sm text-text-dim">Download CGM EDI for multiple jobs by vessel name and voyage number.</p>

      <FilterPanel showDateRange={false} fields={fields} values={{ vesselName, voyageNo, polId, podId }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "vessel", label: "Vessel" },
          { key: "voyage", label: "Voyage" },
          { key: "pol", label: "Origin" },
          { key: "pod", label: "Destination" },
          { key: "etd", label: "ETD" },
          { key: "status", label: "EDI Status" },
          { key: "action", label: "" },
        ]}
        rows={bookings.map((b): SearchableRow => ({
          key: b.id,
          search: [b.jobNo, b.vessel?.name, b.voyage?.voyageNo].filter(Boolean).join(" "),
          cells: {
            jobNo: (
              <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                {b.jobNo ?? "—"}
              </Link>
            ),
            vessel: <span className="text-text-dim">{b.vessel?.name ?? "—"}</span>,
            voyage: <span className="text-text-dim">{b.voyage?.voyageNo ?? "—"}</span>,
            pol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
            pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
            etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
            status: <span className="text-text-dim">{b.ediExports.length > 0 ? "Generated" : "Not Generated"}</span>,
            action: ediFormat ? (
              <form action={generateEdi.bind(null, b.id)}>
                <input type="hidden" name="ediFormatId" value={ediFormat.id} />
                <button type="submit" className="text-accent hover:underline">
                  Generate
                </button>
              </form>
            ) : null,
          },
        }))}
        emptyMessage="No vessel/voyage matches — a vessel and voyage must be assigned before CGM EDI can be downloaded."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
