import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { jtmCodeFromSlug, VOUCHER_TYPE_LABELS } from "@/lib/documents/voucherTypes";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function VoucherListPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const jtmCode = jtmCodeFromSlug(type);
  if (!jtmCode) notFound();

  const session = await getSession();
  if (!session) return null;

  const vouchers = await prisma.voucher.findMany({
    where: { companyId: session.companyId, jtmCode },
    include: { org: true, currency: true },
    orderBy: { voucherDate: "desc" },
  });

  const label = VOUCHER_TYPE_LABELS[jtmCode];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">{label}</h1>
        <Link
          href={`/accounts/vouchers/${type}/new`}
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
        >
          Create
        </Link>
      </div>

      <SearchableTable
        columns={[
          { key: "voucherNo", label: "Voucher No" },
          { key: "date", label: "Date" },
          { key: "org", label: "Organization" },
          { key: "amount", label: "Amount" },
          { key: "status", label: "Status" },
        ]}
        rows={vouchers.map((v): SearchableRow => ({
          key: v.id,
          search: [v.voucherNo, v.org.name, v.currency.code, v.status].filter(Boolean).join(" "),
          cells: {
            voucherNo: (
              <Link href={`/accounts/vouchers/${type}/${v.id}`} className="text-accent hover:underline">
                {v.voucherNo}
              </Link>
            ),
            date: <span className="text-text-dim">{v.voucherDate.toLocaleDateString()}</span>,
            org: v.org.name,
            amount: <>{v.currency.code} {v.amount.toString()}</>,
            status: <span className="text-text-dim">{v.status}</span>,
          },
        }))}
        emptyMessage={`No ${label.toLowerCase()}s yet.`}
        searchPlaceholder="Search by voucher no, organization, status…"
      />
    </div>
  );
}
