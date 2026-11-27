import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { jtmCodeFromSlug, VOUCHER_TYPE_LABELS } from "@/lib/documents/voucherTypes";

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

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Voucher No</th>
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Organization</th>
              <th className="px-3 py-2 font-medium">Amount</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {vouchers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-text-faint">
                  No {label.toLowerCase()}s yet.
                </td>
              </tr>
            )}
            {vouchers.map((v) => (
              <tr key={v.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2">
                  <Link href={`/accounts/vouchers/${type}/${v.id}`} className="text-accent hover:underline">
                    {v.voucherNo}
                  </Link>
                </td>
                <td className="px-3 py-2 text-text-dim">{v.voucherDate.toLocaleDateString()}</td>
                <td className="px-3 py-2 text-text">{v.org.name}</td>
                <td className="px-3 py-2 text-text">
                  {v.currency.code} {v.amount.toString()}
                </td>
                <td className="px-3 py-2 text-text-dim">{v.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
