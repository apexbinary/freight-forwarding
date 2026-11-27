import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ReceivablesPage() {
  const session = await getSession();
  if (!session) return null;

  const invoices = await prisma.voucher.findMany({
    where: { companyId: session.companyId, jtmCode: "SALES_INVOICE", status: { not: "CANCELLED" } },
    include: { org: true, currency: true, allocationsReceived: true },
    orderBy: { voucherDate: "asc" },
  });

  const rows = invoices
    .map((inv) => {
      const allocated = inv.allocationsReceived.reduce((s, a) => s + Number(a.amount), 0);
      return {
        id: inv.id,
        voucherNo: inv.voucherNo,
        date: inv.voucherDate,
        orgName: inv.org.name,
        currency: inv.currency.code,
        amount: Number(inv.amount),
        received: allocated,
        outstanding: Number(inv.amount) - allocated,
      };
    })
    .filter((r) => r.outstanding > 0.001)
    .sort((a, b) => b.outstanding - a.outstanding);

  const totalOutstanding = rows.reduce((s, r) => s + r.outstanding, 0);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Accounts Receivable</h1>
      <p className="mb-4 text-sm text-text-dim">
        Open Sales Invoices (per-invoice outstanding, net of allocated receipts).{" "}
        <Link href="/accounts" className="text-accent hover:underline">
          Back to Accounts
        </Link>
      </p>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Invoice</th>
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Amount</th>
              <th className="px-3 py-2 font-medium">Received</th>
              <th className="px-3 py-2 font-medium">Outstanding</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-text-faint">
                  Nothing outstanding.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/accounts/vouchers/sales-invoice/${r.id}`} className="text-accent hover:underline">
                    {r.voucherNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text-dim">{r.date.toLocaleDateString()}</td>
                <td className="px-3 py-2 text-text">{r.orgName}</td>
                <td className="px-3 py-2 text-text-dim">
                  {r.currency} {r.amount.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-text-dim">
                  {r.currency} {r.received.toFixed(2)}
                </td>
                <td className="px-3 py-2 font-medium text-text">
                  {r.currency} {r.outstanding.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t border-border bg-bg-1 font-medium text-text">
                <td colSpan={5} className="px-3 py-2 text-right">
                  Total Outstanding
                </td>
                <td className="px-3 py-2">{totalOutstanding.toFixed(2)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
