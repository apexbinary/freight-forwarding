import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { GeneratePayrollForm } from "@/components/hr/GeneratePayrollForm";
import { PayrollCreateModal, PayrollEditModal } from "@/components/hr/PayrollCreateModal";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { generatePayroll, createSalaryPayment, updateSalaryPayment } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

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
    ...salaryDateFilter,
  };

  const [payments, employees, branches, currencies] = await Promise.all([
    prisma.salaryPayment.findMany({
      where,
      include: { employee: { include: { branch: true } }, currency: true, branch: true },
      orderBy: { month: "desc" },
    }),
    prisma.employee.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
  ]);

  const canEdit = hasPermission(session, "HR", "edit");
  const canCreate = hasPermission(session, "HR", "create");
  const defaultCurrencyId = currencies.find((c) => c.code === "INR")?.id;

  const employeeOptions = employees.map((e) => ({
    value: e.id,
    label: e.name,
    branchId: e.branchId,
    bankAccountName: e.bankAccountName,
    casualLeaveDays: e.casualLeaveDays,
    annualLeaveDays: e.annualLeaveDays,
    sickLeaveDays: e.sickLeaveDays,
    monthlySalary: e.monthlySalary?.toString(),
  }));
  const branchOptions = branches.map((b) => ({ value: b.id, label: b.name }));
  const currencyOptions = currencies.map((c) => ({ value: c.id, label: c.code }));

  const fields: FilterFieldDef[] = [
    { type: "select", name: "employeeId", label: "Employee", options: employees.map((e) => ({ value: e.id, label: e.name })) },
    { type: "text", name: "salaryDate", label: "Salary Date", placeholder: "YYYY-MM-DD" },
  ];

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Payroll</h1>
        <div className="flex items-center gap-2">
          <GeneratePayrollForm action={generatePayroll} />
          {canCreate && (
            <PayrollCreateModal
              action={createSalaryPayment}
              employees={employeeOptions}
              branches={branchOptions}
              currencies={currencyOptions}
              defaultCurrencyId={defaultCurrencyId}
            />
          )}
        </div>
      </div>
      <p className="mb-4 text-sm text-text-dim">
        No date range here — a payroll run is keyed by pay-period month, not a single day, so Today-only would
        always come up empty.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ employeeId, salaryDate }} />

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
            { key: "action", label: "", align: "right" },
          ]}
          rows={payments.map((p): SearchableRow => {
            const salaryMonth = p.month.toLocaleDateString(undefined, { year: "numeric", month: "long" });
            return {
              key: p.id,
              search: [p.employee.employeeCode, p.employee.name, salaryMonth, p.voucherNo].filter(Boolean).join(" "),
              cells: {
                code: <span className="text-text-dim">{p.employee.employeeCode}</span>,
                employeeName: p.employee.name,
                designation: <span className="text-text-dim">{p.employee.designation ?? "—"}</span>,
                department: <span className="text-text-dim">{p.employee.department ?? "—"}</span>,
                branch: <span className="text-text-dim">{p.branch?.name ?? p.employee.branch?.name ?? "—"}</span>,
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
                action:
                  canEdit ? (
                    <PayrollEditModal
                      action={updateSalaryPayment.bind(null, p.id)}
                      employees={employeeOptions}
                      branches={branchOptions}
                      currencies={currencyOptions}
                      defaultCurrencyId={defaultCurrencyId}
                      initialValues={{
                        employeeId: p.employeeId,
                        acName: p.employee.bankAccountName ?? "",
                        branchId: p.branchId ?? p.employee.branchId ?? "",
                        salaryDate: p.salaryDate ? p.salaryDate.toISOString().slice(0, 10) : "",
                        salaryMonth: p.month.toISOString().slice(0, 7),
                        clDays: p.clDays ?? "",
                        plDays: p.plDays ?? "",
                        slDays: p.slDays ?? "",
                        workingDays: p.workingDays ?? "",
                        drCr: p.drCr ?? "",
                        currencyId: p.currencyId ?? "",
                        amount: p.amount.toString(),
                        paymentType: p.paymentType ?? "",
                        remarks: p.remarks ?? "",
                      }}
                    />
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
