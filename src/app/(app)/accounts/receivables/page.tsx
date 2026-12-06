import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

export default async function ReceivablesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const orgId = param(sp, "orgId");
  const voucherNo = param(sp, "voucherNo");

  const [branches, orgs] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.VoucherWhereInput = {
    companyId: session.companyId,
    jtmCode: "SALES_INVOICE",
    status: { not: "CANCELLED" },
    ...(branchId ? { branchId } : {}),
    ...(orgId ? { orgId } : {}),
    ...(voucherNo ? { voucherNo: { contains: voucherNo, mode: "insensitive" } } : {}),
  };

  const invoices = await prisma.voucher.findMany({
    where,
    include: { org: true, currency: true, allocationsReceived: true, branch: true },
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
        branchName: inv.branch.name,
        currency: inv.currency.code,
        amount: Number(inv.amount),
        received: allocated,
        outstanding: Number(inv.amount) - allocated,
      };
    })
    .filter((r) => r.outstanding > 0.001)
    .sort((a, b) => b.outstanding - a.outstanding);

  const totalOutstanding = rows.reduce((s, r) => s + r.outstanding, 0);

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "orgId", label: "Client", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
    { type: "text", name: "voucherNo", label: "Invoice No" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Accounts Receivable</h1>
      <p className="mb-4 text-sm text-text-dim">
        Open Sales Invoices (per-invoice outstanding, net of allocated receipts) — no date range here, since
        outstanding is always as-of-now, not scoped to a single day.{" "}
        <Link href="/accounts" className="text-accent hover:underline">
          Back to Accounts
        </Link>
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ branchId, orgId, voucherNo }} />

      <SearchableTable
        columns={[
          { key: "invoice", label: "Invoice" },
          { key: "date", label: "Date" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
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
            branch: <span className="text-text-dim">{r.branchName}</span>,
            amount: <span className="text-text-dim">{r.currency} {r.amount.toFixed(2)}</span>,
            received: <span className="text-text-dim">{r.currency} {r.received.toFixed(2)}</span>,
            outstanding: <span className="font-medium text-text">{r.currency} {r.outstanding.toFixed(2)}</span>,
          },
        }))}
        emptyMessage="Nothing outstanding."
        searchPlaceholder="Refine within these results…"
        footer={
          rows.length > 0 ? (
            <tfoot>
              <tr className="border-t border-border bg-bg-1 font-medium text-text">
                <td colSpan={6} className="px-3 py-2 text-right">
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
