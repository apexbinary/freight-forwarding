import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { GeneratePayrollForm } from "@/components/hr/GeneratePayrollForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { generatePayroll, markSalaryPaid } from "../actions";

export default async function PayrollPage() {
  const session = await getSession();
  if (!session) return null;

  const payments = await prisma.salaryPayment.findMany({
    where: { companyId: session.companyId },
    include: { employee: true },
    orderBy: { month: "desc" },
  });

  const canEdit = hasPermission(session, "HR", "edit");

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Payroll</h1>
      <GeneratePayrollForm action={generatePayroll} />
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
        emptyMessage="No payroll runs yet."
        searchPlaceholder="Search by employee, month, status…"
      />
    </div>
  );
}
