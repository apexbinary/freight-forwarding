import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

// 04-reference-field-inventory.md R-D14 "Nomination / Salesperson Report
// Summary" (page 916) — Details' rollup sibling, grouped by Department +
// Salesperson. "Category" isn't modeled (no nomination/category concept
// anywhere in this clone) — always "—".
export default async function NominationSalespersonSummaryPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");
  const salesPersonId = param(sp, "salesPersonId");

  const dateColumn = dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    [dateColumn]: { gte: from, lte: to },
    ...(department ? { department: department as Department } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { salesPerson: true },
    take: 500,
  });

  type Group = { department: string; salesPerson: string; count: number; bkgChargeableUnit: number; mode: string; exim: string };
  const groups = new Map<string, Group>();
  for (const b of bookings) {
    const key = `${b.department}:${b.salesPersonId ?? "none"}`;
    const mode = b.department.startsWith("AIR") ? "AIR" : b.department.includes("FCL") ? "FCL" : b.department.includes("LCL") ? "LCL" : "—";
    const exim = b.department.includes("EXPORT") ? "EXPORT" : b.department.includes("IMPORT") ? "IMPORT" : "—";
    const entry = groups.get(key) ?? { department: b.department, salesPerson: b.salesPerson?.displayName ?? "—", count: 0, bkgChargeableUnit: 0, mode, exim };
    entry.count += 1;
    entry.bkgChargeableUnit += Number(b.volume ?? b.grossWeight ?? 0);
    groups.set(key, entry);
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Nomination / Salesperson Report Summary</h1>
      <p className="mb-4 text-sm text-text-dim">Rolled up by department and salesperson.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, department, jobNo, shipmentNo, salesPersonId }} />

      <SearchableTable
        columns={[
          { key: "department", label: "Department" },
          { key: "salesPerson", label: "Salesperson" },
          { key: "chargeableUnit", label: "Chareable unit", align: "right" },
          { key: "exim", label: "EXIM" },
          { key: "bkgChargeableUnit", label: "BKG Chareable Unit", align: "right" },
          { key: "mode", label: "AIR/FCL/LCL" },
          { key: "category", label: "Category" },
          { key: "deptCode", label: "Dept Code" },
        ]}
        rows={[...groups.values()].map((g): SearchableRow => ({
          key: `${g.department}-${g.salesPerson}`,
          search: [g.department, g.salesPerson].join(" "),
          cells: {
            department: <span className="text-text-dim">{g.department.replaceAll("_", " ")}</span>,
            salesPerson: <span className="text-text-dim">{g.salesPerson}</span>,
            chargeableUnit: <span className="text-text-dim">{g.count}</span>,
            exim: <span className="text-text-dim">{g.exim}</span>,
            bkgChargeableUnit: <span className="text-text-dim">{g.bkgChargeableUnit.toFixed(2)}</span>,
            mode: <span className="text-text-dim">{g.mode}</span>,
            category: <span className="text-text-dim">—</span>,
            deptCode: <span className="text-text-dim">{g.department}</span>,
          },
        }))}
        emptyMessage="No shipments match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
