import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { GeneratePayrollForm } from "@/components/hr/GeneratePayrollForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { generatePayroll, markSalaryPaid } from "../actions";
import type { Prisma, SalaryPaymentStatus } from "@/generated/prisma/client";

export default async function PayrollPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const employeeId = param(sp, "employeeId");
  const status = param(sp, "status");

  const where: Prisma.SalaryPaymentWhereInput = {
    companyId: session.companyId,
    ...(employeeId ? { employeeId } : {}),
    ...(status ? { status: status as SalaryPaymentStatus } : {}),
  };

  const [payments, employees] = await Promise.all([
    prisma.salaryPayment.findMany({ where, include: { employee: true }, orderBy: { month: "desc" } }),
    prisma.employee.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const canEdit = hasPermission(session, "HR", "edit");

  const fields: FilterFieldDef[] = [
    { type: "select", name: "employeeId", label: "Employee", options: employees.map((e) => ({ value: e.id, label: e.name })) },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["PENDING", "PAID"].map((s) => ({ value: s, label: s })),
    },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Payroll</h1>
      <p className="mb-4 text-sm text-text-dim">
        No date range here — a payroll run is keyed by pay-period month, not a single day, so Today-only would
        always come up empty.
      </p>
      <GeneratePayrollForm action={generatePayroll} />

      <FilterPanel showDateRange={false} fields={fields} values={{ employeeId, status }} />

      <SearchableTable
        columns={[
          { key: "employee", label: "Employee" },
          { key: "month", label: "Month" },
          { key: "amount", label: "Amount" },
          { key: "status", label: "Status" },
          { key: "action", label: "", align: "right" },
        ]}
        rows={payments.map((p): SearchableRow => {
          const month = p.month.toLocaleDateString(undefined, { year: "numeric", month: "long" });
          return {
            key: p.id,
            search: [p.employee.name, month, p.status].filter(Boolean).join(" "),
            cells: {
              employee: p.employee.name,
              month: <span className="text-text-dim">{month}</span>,
              amount: <span className="text-text-dim">{p.amount.toString()}</span>,
              status: <span className="text-text-dim">{p.status}</span>,
              action:
                canEdit && p.status === "PENDING" ? (
                  <form action={markSalaryPaid.bind(null, p.id)}>
                    <button type="submit" className="text-accent hover:underline">
                      Mark Paid
                    </button>
                  </form>
                ) : (
                  ""
                ),
            },
          };
        })}
        emptyMessage="No payroll runs match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
