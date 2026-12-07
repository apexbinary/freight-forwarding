import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import type { Department } from "@/generated/prisma/client";

// 04-reference-field-inventory.md M7 "Salesperson Performance with
// Departmentwise" (page SALESPERSON_DEPT_PERFORMANCE): filters Date Range,
// From, To, Created Branch, Salesperson, Department. Result columns
// (confirmed with rows): Salesperson, Department, Branch, No of Pcs, No of
// Container, Volume, G.Weight, A Sale, A Cost, A GP — 04 notes
// "right-hand columns not fully read", i.e. more columns exist past A GP
// that aren't confirmed; not rendered here (TODO).
export default async function SalespersonDepartmentwisePerformancePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");

  const [branches, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const bookings = await prisma.booking.findMany({
    where: {
      companyId: session.companyId,
      jobDate: { gte: from, lte: to },
      ...(branchId ? { branchId } : {}),
      ...(salesPersonId ? { salesPersonId } : {}),
      ...(department ? { department: department as Department } : {}),
    },
    include: { branch: true, salesPerson: true, containers: true, charges: true },
  });

  type Group = {
    salesperson: string;
    department: string;
    branch: string;
    noOfPcs: number;
    noOfContainer: number;
    volume: number;
    grossWeight: number;
    aSale: number;
    aCost: number;
  };
  const groups = new Map<string, Group>();

  for (const b of bookings) {
    const key = `${b.salesPersonId ?? "unassigned"}:${b.department}:${b.branchId}`;
    const g: Group =
      groups.get(key) ?? {
        salesperson: b.salesPerson?.displayName ?? "Unassigned",
        department: b.department.replaceAll("_", " "),
        branch: b.branch.name,
        noOfPcs: 0,
        noOfContainer: 0,
        volume: 0,
        grossWeight: 0,
        aSale: 0,
        aCost: 0,
      };
    for (const c of b.containers) {
      g.noOfPcs += c.pcs ?? 0;
      g.noOfContainer += 1;
      g.volume += Number(c.volume ?? 0);
      g.grossWeight += Number(c.grossWeight ?? 0);
    }
    for (const c of b.charges) {
      g.aSale += Number(c.qty) * Number(c.saleRate);
      g.aCost += Number(c.qty) * Number(c.costRate);
    }
    groups.set(key, g);
  }

  const rows: SearchableRow[] = Array.from(groups.entries())
    .sort((a, b) => (b[1].aSale - b[1].aCost) - (a[1].aSale - a[1].aCost))
    .map(([key, g]) => ({
      key,
      search: `${g.salesperson} ${g.department} ${g.branch}`,
      cells: {
        salesperson: g.salesperson,
        department: g.department,
        branch: g.branch,
        noOfPcs: <span className="text-text-dim">{g.noOfPcs || "—"}</span>,
        noOfContainer: <span className="text-text-dim">{g.noOfContainer || "—"}</span>,
        volume: <span className="text-text-dim">{g.volume || "—"}</span>,
        grossWeight: <span className="text-text-dim">{g.grossWeight || "—"}</span>,
        aSale: <span className="text-text-dim">{g.aSale.toFixed(2)}</span>,
        aCost: <span className="text-text-dim">{g.aCost.toFixed(2)}</span>,
        aGp: <span className="text-text-dim">{(g.aSale - g.aCost).toFixed(2)}</span>,
      },
    }));

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Salesperson Performance with Departmentwise</h1>
      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), branchId, salesPersonId, department }}
      />
      <SearchableTable
        columns={[
          { key: "salesperson", label: "Salesperson" },
          { key: "department", label: "Department" },
          { key: "branch", label: "Branch" },
          { key: "noOfPcs", label: "No of Pcs" },
          { key: "noOfContainer", label: "No of Container" },
          { key: "volume", label: "Volume" },
          { key: "grossWeight", label: "G.Weight" },
          { key: "aSale", label: "A Sale" },
          { key: "aCost", label: "A Cost" },
          { key: "aGp", label: "A GP" },
        ]}
        rows={rows}
        emptyMessage="No bookings match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
