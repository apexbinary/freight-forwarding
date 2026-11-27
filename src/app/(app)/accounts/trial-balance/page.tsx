import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function TrialBalancePage() {
  const session = await getSession();
  if (!session) return null;

  const accounts = await prisma.chartOfAccount.findMany({
    where: { companyId: session.companyId },
    include: { glEntries: true },
    orderBy: { code: "asc" },
  });

  const rows = accounts
    .map((a) => {
      const debit = a.glEntries.reduce((s, e) => s + Number(e.debit), 0);
      const credit = a.glEntries.reduce((s, e) => s + Number(e.credit), 0);
      return { id: a.id, code: a.code, name: a.name, type: a.type, debit, credit };
    })
    .filter((r) => r.debit > 0 || r.credit > 0);

  const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
  const totalCredit = rows.reduce((s, r) => s + r.credit, 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.01;

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Trial Balance</h1>
      <p className="mb-4 text-sm text-text-dim">
        Posted vouchers only. <Link href="/accounts" className="text-accent hover:underline">Back to Accounts</Link>
      </p>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Account</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Debit</th>
              <th className="px-3 py-2 font-medium">Credit</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-text-faint">
                  No posted vouchers yet.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text">
                  {r.code} — {r.name}
                </td>
                <td className="px-3 py-2 text-text-dim">{r.type}</td>
                <td className="px-3 py-2 text-text-dim">{r.debit > 0 ? r.debit.toFixed(2) : ""}</td>
                <td className="px-3 py-2 text-text-dim">{r.credit > 0 ? r.credit.toFixed(2) : ""}</td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t border-border bg-bg-1 font-medium text-text">
                <td colSpan={2} className="px-3 py-2 text-right">
                  Total {balanced ? "(balanced)" : "(NOT balanced)"}
                </td>
                <td className="px-3 py-2">{totalDebit.toFixed(2)}</td>
                <td className="px-3 py-2">{totalCredit.toFixed(2)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
