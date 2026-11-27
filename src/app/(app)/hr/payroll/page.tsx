import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { GeneratePayrollForm } from "@/components/hr/GeneratePayrollForm";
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
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Employee</th>
              <th className="px-3 py-2 font-medium">Month</th>
              <th className="px-3 py-2 font-medium">Amount</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-text-faint">
                  No payroll runs yet.
                </td>
              </tr>
            )}
            {payments.map((p) => (
              <tr key={p.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">{p.employee.name}</td>
                <td className="px-3 py-2 text-text-dim">
                  {p.month.toLocaleDateString(undefined, { year: "numeric", month: "long" })}
                </td>
                <td className="px-3 py-2 text-text-dim">{p.amount.toString()}</td>
                <td className="px-3 py-2 text-text-dim">{p.status}</td>
                <td className="px-3 py-2 text-right">
                  {canEdit && p.status === "PENDING" && (
                    <form action={markSalaryPaid.bind(null, p.id)}>
                      <button type="submit" className="text-accent hover:underline">
                        Mark Paid
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
