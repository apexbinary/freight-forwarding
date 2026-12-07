import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { GeneratePayrollForm } from "@/components/hr/GeneratePayrollForm";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { generatePayroll, markSalaryPaid } from "../actions";
import type { Prisma, SalaryPaymentStatus } from "@/generated/prisma/client";

// 04-reference-field-inventory.md "Pay Roll" (H3): 25 result columns.
// "Prepare Payroll" (Generate WPS) and "Copy Payroll" are deliberately not
// built — 05-irresolvable-items.md H-3/H-4 flag both as needing approval
// and data (Employer MOL No., bank routing code) that isn't available here.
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
  const salaryDate = param(sp, "salaryDate");

  let salaryDateFilter: Prisma.SalaryPaymentWhereInput = {};
  if (salaryDate) {
    const day = new Date(salaryDate);
    if (!Number.isNaN(day.getTime())) {
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate());
      const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
      salaryDateFilter = { salaryDate: { gte: start, lt: end } };
    }
  }

  const where: Prisma.SalaryPaymentWhereInput = {
    companyId: session.companyId,
    ...(employeeId ? { employeeId } : {}),
    ...(status ? { status: status as SalaryPaymentStatus } : {}),
    ...salaryDateFilter,
  };

  const [payments, employees] = await Promise.all([
    prisma.salaryPayment.findMany({
      where,
      include: { employee: { include: { branch: true } }, currency: true },
      orderBy: { month: "desc" },
    }),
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
    { type: "text", name: "salaryDate", label: "Salary Date", placeholder: "YYYY-MM-DD" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Payroll</h1>
      <p className="mb-4 text-sm text-text-dim">
        No date range here — a payroll run is keyed by pay-period month, not a single day, so Today-only would
        always come up empty.
      </p>
      <GeneratePayrollForm action={generatePayroll} />

      <FilterPanel showDateRange={false} fields={fields} values={{ employeeId, status, salaryDate }} />

      <div className="overflow-x-auto">
        <SearchableTable
          columns={[
            { key: "code", label: "Code" },
            { key: "employeeName", label: "Employee Name" },
            { key: "designation", label: "Designation" },
            { key: "department", label: "Department" },
            { key: "branch", label: "Branch" },
            { key: "salaryMonth", label: "Salary Month" },
            { key: "salaryDate", label: "Salary Date" },
            { key: "doj", label: "DOJ" },
            { key: "uanNo", label: "UAN No" },
            { key: "panNo", label: "PAN No" },
            { key: "bankName", label: "Bank Name" },
            { key: "accountName", label: "Account Name" },
            { key: "noOfCl", label: "No. of CL", align: "right" },
            { key: "noOfPl", label: "No. of PL", align: "right" },
            { key: "noOfSl", label: "No. of SL", align: "right" },
            { key: "noOfWorkingDays", label: "No. of Working Days", align: "right" },
            { key: "earnings", label: "Earnings", align: "right" },
            { key: "deductions", label: "Deductions", align: "right" },
            { key: "salaryAmount", label: "Salary Amount", align: "right" },
            { key: "currency", label: "Currency" },
            { key: "drCr", label: "Dr/Cr" },
            { key: "paymentType", label: "Payment Type" },
            { key: "payName", label: "Pay Name" },
            { key: "chequeRefNo", label: "Cheque/ref No" },
            { key: "chequeRefDate", label: "Cheque/ref Date" },
            { key: "voucherNo", label: "Voucher No." },
            { key: "remarks", label: "Remarks" },
            { key: "status", label: "Status" },
            { key: "action", label: "", align: "right" },
          ]}
          rows={payments.map((p): SearchableRow => {
            const salaryMonth = p.month.toLocaleDateString(undefined, { year: "numeric", month: "long" });
            return {
              key: p.id,
              search: [p.employee.employeeCode, p.employee.name, salaryMonth, p.status, p.voucherNo].filter(Boolean).join(" "),
              cells: {
                code: <span className="text-text-dim">{p.employee.employeeCode}</span>,
                employeeName: p.employee.name,
                designation: <span className="text-text-dim">{p.employee.designation ?? "—"}</span>,
                department: <span className="text-text-dim">{p.employee.department ?? "—"}</span>,
                branch: <span className="text-text-dim">{p.employee.branch?.name ?? "—"}</span>,
                salaryMonth: <span className="text-text-dim">{salaryMonth}</span>,
                salaryDate: <span className="text-text-dim">{p.salaryDate ? p.salaryDate.toLocaleDateString() : "—"}</span>,
                doj: <span className="text-text-dim">{p.employee.joiningDate ? p.employee.joiningDate.toLocaleDateString() : "—"}</span>,
                uanNo: <span className="text-text-dim">{p.employee.uanNo ?? "—"}</span>,
                panNo: <span className="text-text-dim">{p.employee.panNo ?? "—"}</span>,
                bankName: <span className="text-text-dim">{p.employee.bankName ?? "—"}</span>,
                accountName: <span className="text-text-dim">{p.employee.bankAccountName ?? "—"}</span>,
                noOfCl: <span className="text-text-dim">{p.clDays ?? "—"}</span>,
                noOfPl: <span className="text-text-dim">{p.plDays ?? "—"}</span>,
                noOfSl: <span className="text-text-dim">{p.slDays ?? "—"}</span>,
                noOfWorkingDays: <span className="text-text-dim">{p.workingDays ?? "—"}</span>,
                earnings: <span className="text-text-dim">{p.earnings ? p.earnings.toString() : "—"}</span>,
                deductions: <span className="text-text-dim">{p.deductions ? p.deductions.toString() : "—"}</span>,
                salaryAmount: <span className="text-text-dim">{p.amount.toString()}</span>,
                currency: <span className="text-text-dim">{p.currency?.code ?? "—"}</span>,
                drCr: <span className="text-text-dim">{p.drCr ?? "—"}</span>,
                paymentType: <span className="text-text-dim">{p.paymentType ?? "—"}</span>,
                payName: <span className="text-text-dim">{p.payName ?? "—"}</span>,
                chequeRefNo: <span className="text-text-dim">{p.chequeRefNo ?? "—"}</span>,
                chequeRefDate: <span className="text-text-dim">{p.chequeRefDate ? p.chequeRefDate.toLocaleDateString() : "—"}</span>,
                voucherNo: <span className="text-text-dim">{p.voucherNo ?? "—"}</span>,
                remarks: <span className="text-text-dim">{p.remarks ?? "—"}</span>,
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
    </div>
  );
}
