import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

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
      <SearchableTable
        columns={[
          { key: "invoice", label: "Invoice" },
          { key: "date", label: "Date" },
          { key: "client", label: "Client" },
          { key: "amount", label: "Amount" },
          { key: "received", label: "Received" },
          { key: "outstanding", label: "Outstanding" },
        ]}
        rows={rows.map((r): SearchableRow => ({
          key: r.id,
          search: [r.voucherNo, r.orgName, r.currency].filter(Boolean).join(" "),
          cells: {
            invoice: (
              <Link href={`/accounts/vouchers/sales-invoice/${r.id}`} className="text-accent hover:underline">
                {r.voucherNo}
              </Link>
            ),
            date: <span className="text-text-dim">{r.date.toLocaleDateString()}</span>,
            client: r.orgName,
            amount: <span className="text-text-dim">{r.currency} {r.amount.toFixed(2)}</span>,
            received: <span className="text-text-dim">{r.currency} {r.received.toFixed(2)}</span>,
            outstanding: <span className="font-medium text-text">{r.currency} {r.outstanding.toFixed(2)}</span>,
          },
        }))}
        emptyMessage="Nothing outstanding."
        searchPlaceholder="Search by invoice no, client, currency…"
        footer={
          rows.length > 0 ? (
            <tfoot>
              <tr className="border-t border-border bg-bg-1 font-medium text-text">
                <td colSpan={5} className="px-3 py-2 text-right">
                  Total Outstanding
                </td>
                <td className="px-3 py-2">{totalOutstanding.toFixed(2)}</td>
              </tr>
            </tfoot>
          ) : undefined
        }
      />
    </div>
  );
}
