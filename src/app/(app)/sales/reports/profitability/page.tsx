import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "JOB_CLOSE_DATE", label: "Job Close Date" },
];

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

function money(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 04 Reports-Sales "Profitability Report", opens as "Salesperson Job
// Profitability Report". P/A Sale-Cost-GP columns render from the same
// computed charge-line numbers (no separate provisional-vs-actual
// field exists), matching the documented precedent in
// lib/reports/profitability.ts.
export default async function SalespersonJobProfitabilityPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const dateColumn = dateField === "JOB_CLOSE_DATE" ? "jobClosedDate" : "jobDate";
  const fromParam = param(sp, "from");
  const toParam = param(sp, "to");
  const salesPersonId = param(sp, "salesPersonId");

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const from = fromParam ? new Date(fromParam) : defaultFrom;
  const to = toParam ? new Date(`${toParam}T23:59:59.999`) : now;

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    [dateColumn]: { gte: from, lte: to },
    ...(salesPersonId ? { salesPersonId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { salesPerson: true, createdBy: true, clientOrg: true, pol: { include: { country: true } }, pod: true, containers: true, charges: true },
    orderBy: { jobDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Salesperson Job Profitability Report</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ dateField, from: fromParam, to: toParam, salesPersonId }} />

      <SearchableTable
        columns={[
          { key: "link", label: "" },
          { key: "salesperson", label: "Salesperson" },
          { key: "department", label: "Department" },
          { key: "name", label: "Name" },
          { key: "jobNo", label: "Job No." },
          { key: "jobDate", label: "Job Date" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "etd", label: "ETD" },
          { key: "eta", label: "ETA" },
          { key: "origin", label: "Origin" },
          { key: "destination", label: "Destination" },
          { key: "jobStatus", label: "Job Status" },
          { key: "gWeight", label: "G.Weight", align: "right" },
          { key: "volume", label: "Volume", align: "right" },
          { key: "pSale", label: "P.Sale", align: "right" },
          { key: "pCost", label: "P.Cost", align: "right" },
          { key: "pGp", label: "P.GP", align: "right" },
          { key: "aSale", label: "A.Sale", align: "right" },
          { key: "aCost", label: "A.Cost", align: "right" },
          { key: "aGp", label: "A.GP", align: "right" },
          { key: "jobCloseDate", label: "Job Close Date" },
          { key: "polCountry", label: "POL Country" },
          { key: "hblNo", label: "HBL No." },
          { key: "mblNo", label: "MBL No." },
          { key: "createdBy", label: "Created By" },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const sale = sum(b.charges.map((c) => Number(c.qty) * Number(c.saleRate)));
          const cost = sum(b.charges.map((c) => Number(c.qty) * Number(c.costRate)));
          const gp = sale - cost;
          const gWeight = sum(b.containers.map((c) => c.grossWeight));
          const volume = sum(b.containers.map((c) => c.volume));

          return {
            key: b.id,
            search: [b.jobNo, b.shipmentNo, b.clientOrg.name].filter(Boolean).join(" "),
            cells: {
              link: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  Edit
                </Link>
              ),
              salesperson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              name: b.clientOrg.name,
              jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
              jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
              etd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
              eta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
              origin: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
              destination: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
              jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
              gWeight: <span className="text-text-dim">{money(gWeight)}</span>,
              volume: <span className="text-text-dim">{money(volume)}</span>,
              pSale: <span className="text-text-dim">{money(sale)}</span>,
              pCost: <span className="text-text-dim">{money(cost)}</span>,
              pGp: <span className="text-text-dim">{money(gp)}</span>,
              aSale: <span className="text-text-dim">{money(sale)}</span>,
              aCost: <span className="text-text-dim">{money(cost)}</span>,
              aGp: <span className="text-text-dim">{money(gp)}</span>,
              jobCloseDate: <span className="text-text-dim">{b.jobClosedDate ? b.jobClosedDate.toLocaleDateString() : "—"}</span>,
              polCountry: <span className="text-text-dim">{b.pol?.country.name ?? "—"}</span>,
              hblNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
              createdBy: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
