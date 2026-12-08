import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SalaryUploadForm } from "@/components/hr/SalaryUploadForm";
import { uploadSalaryLedger } from "../actions";

// 04-reference-field-inventory.md H4 "Salary Ledger Upload" — paste-box
// bulk upload, same two-input-style convention as the other bulk-upload
// screens already in this app (Container No./Transport/Truck Position).
export default async function SalaryUploadPage() {
  const session = await getSession();
  if (!session) return null;

  const [divisions, recent] = await Promise.all([
    prisma.division.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.salaryPayment.findMany({
      where: { companyId: session.companyId, period: { not: null } },
      include: { employee: true, currency: true, division: true },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Salary Upload - Payroll</h1>
      <p className="mb-4 text-sm text-text-dim">
        Paste one row per employee instead of an Excel upload — same convention as Container No./Transport upload.
        Employee Code must match an existing employee&apos;s Code.
      </p>

      <SalaryUploadForm action={uploadSalaryLedger} divisions={divisions.map((d) => ({ value: d.id, label: d.name }))} />

      <h2 className="mb-2 text-sm font-semibold text-text">Recent Uploads</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-text-faint">
              <th className="py-1 pr-4">Employee</th>
              <th className="py-1 pr-4">Salary Date</th>
              <th className="py-1 pr-4">Period</th>
              <th className="py-1 pr-4">Category</th>
              <th className="py-1 pr-4">Division</th>
              <th className="py-1 pr-4 text-right">Earnings</th>
              <th className="py-1 pr-4 text-right">Deductions</th>
              <th className="py-1 pr-4">Currency</th>
              <th className="py-1 pr-4 text-right">Ex.Rate</th>
              <th className="py-1 pr-4">Narration</th>
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 && (
              <tr>
                <td colSpan={10} className="py-2 text-text-faint">
                  No salary ledger uploads yet.
                </td>
              </tr>
            )}
            {recent.map((p) => (
              <tr key={p.id} className="border-t border-border-soft">
                <td className="py-1 pr-4 text-text">
                  {p.employee.employeeCode} — {p.employee.name}
                </td>
                <td className="py-1 pr-4 text-text-dim">{p.salaryDate ? p.salaryDate.toLocaleDateString() : "—"}</td>
                <td className="py-1 pr-4 text-text-dim">{p.period ?? "—"}</td>
                <td className="py-1 pr-4 text-text-dim">{p.category ?? "—"}</td>
                <td className="py-1 pr-4 text-text-dim">{p.division?.name ?? "—"}</td>
                <td className="py-1 pr-4 text-right text-text-dim">{p.earnings?.toString() ?? "—"}</td>
                <td className="py-1 pr-4 text-right text-text-dim">{p.deductions?.toString() ?? "—"}</td>
                <td className="py-1 pr-4 text-text-dim">{p.currency?.code ?? "—"}</td>
                <td className="py-1 pr-4 text-right text-text-dim">{p.exRate?.toString() ?? "—"}</td>
                <td className="py-1 pr-4 text-text-dim">{p.narration ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
