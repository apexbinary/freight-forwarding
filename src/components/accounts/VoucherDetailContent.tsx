import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { RecordSidebar } from "@/components/RecordSidebar";
import { AllocationForm } from "@/components/accounts/AllocationForm";
import { ChangeStatusForm } from "@/components/accounts/ChangeStatusForm";
import { jtmCodeFromSlug, VOUCHER_TYPE_LABELS, INVOICE_TYPES, slugFromJtmCode } from "@/lib/documents/voucherTypes";
import { getOpenInvoices } from "@/lib/accounts/outstanding";
import { changeVoucherStatus, allocateVoucher, deallocateVoucher } from "@/app/(app)/accounts/actions";

const PAYMENT_INVOICE_TYPE = {
  RECEIPT_VOUCHER: "SALES_INVOICE",
  PAYMENT_VOUCHER: "PURCHASE_INVOICE",
} as const;

export async function VoucherDetailContent({
  type,
  id,
  showBackLink = true,
}: {
  type: string;
  id: string;
  showBackLink?: boolean;
}) {
  const jtmCode = jtmCodeFromSlug(type);
  if (!jtmCode) notFound();

  const session = await getSession();
  if (!session) notFound();

  const voucher = await prisma.voucher.findFirst({
    where: { id, companyId: session.companyId, jtmCode },
    include: {
      org: true,
      currency: true,
      saleChargeLines: { include: { chargeMaster: true, booking: true } },
      costChargeLines: { include: { chargeMaster: true, booking: true } },
      allocationsMade: { include: { invoiceVoucher: true } },
      allocationsReceived: { include: { paymentVoucher: true } },
      glEntries: { include: { account: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!voucher) notFound();

  const lines = INVOICE_TYPES.includes(jtmCode)
    ? jtmCode === "SALES_INVOICE"
      ? voucher.saleChargeLines
      : voucher.costChargeLines
    : [];

  const pathname = `/accounts/vouchers/${type}/${voucher.id}`;
  const boundChangeStatus = changeVoucherStatus.bind(null, voucher.id, pathname);
  const boundAllocate = allocateVoucher.bind(null, voucher.id, pathname);

  const isPaymentType = jtmCode === "RECEIPT_VOUCHER" || jtmCode === "PAYMENT_VOUCHER";
  const isInvoiceType = INVOICE_TYPES.includes(jtmCode);

  const allocatedOut = voucher.allocationsMade.reduce((s, a) => s + Number(a.amount), 0);
  const allocatedIn = voucher.allocationsReceived.reduce((s, a) => s + Number(a.amount), 0);
  const unallocated = Number(voucher.amount) - allocatedOut;
  const outstanding = Number(voucher.amount) - allocatedIn;

  const openInvoices = isPaymentType
    ? await getOpenInvoices(session.companyId, voucher.orgId, PAYMENT_INVOICE_TYPE[jtmCode as "RECEIPT_VOUCHER" | "PAYMENT_VOUCHER"])
    : [];

  return (
    <div>
      <DetailHeader
        title={voucher.voucherNo}
        subtitle={`${VOUCHER_TYPE_LABELS[jtmCode]} · ${voucher.org.name}`}
        backHref={`/accounts/vouchers/${type}`}
        status={voucher.status}
        showBackLink={showBackLink}
      />

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1 space-y-4">
          <div className="grid max-w-xl grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-text-faint">Voucher Date</div>
              <div className="text-text">{voucher.voucherDate.toLocaleDateString()}</div>
            </div>
            <div>
              <div className="text-text-faint">Amount</div>
              <div className="text-text">
                {voucher.currency.code} {voucher.amount.toString()}
              </div>
            </div>
            {isPaymentType && (
              <div>
                <div className="text-text-faint">Unallocated</div>
                <div className="text-text">
                  {voucher.currency.code} {unallocated.toFixed(2)}
                </div>
              </div>
            )}
            {isInvoiceType && (
              <div>
                <div className="text-text-faint">Outstanding</div>
                <div className="text-text">
                  {voucher.currency.code} {outstanding.toFixed(2)}
                </div>
              </div>
            )}
            {voucher.remarks && (
              <div className="col-span-2">
                <div className="text-text-faint">Remarks</div>
                <div className="text-text">{voucher.remarks}</div>
              </div>
            )}
          </div>

          {lines.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase text-text-faint">Charge Lines</div>
              <ul className="space-y-1 text-sm">
                {lines.map((l) => (
                  <li key={l.id} className="text-text">
                    {l.chargeMaster.name} — {l.booking.enquiryNo}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isPaymentType && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase text-text-faint">Allocate to Invoice</div>
              <AllocationForm
                action={boundAllocate}
                invoices={openInvoices.map((inv) => ({
                  value: inv.id,
                  label: `${inv.voucherNo} — outstanding ${inv.currency.code} ${inv.outstanding.toFixed(2)}`,
                }))}
              />
              <ul className="mt-2 space-y-1 text-sm">
                {voucher.allocationsMade.length === 0 && (
                  <li className="text-text-faint">No allocations yet.</li>
                )}
                {voucher.allocationsMade.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 text-text">
                    {voucher.currency.code} {a.amount.toString()} → {a.invoiceVoucher.voucherNo}
                    <form action={deallocateVoucher.bind(null, a.id, pathname)}>
                      <button type="submit" className="text-danger hover:underline">
                        Remove
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isInvoiceType && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase text-text-faint">Payments Received</div>
              <ul className="space-y-1 text-sm">
                {voucher.allocationsReceived.length === 0 && (
                  <li className="text-text-faint">No payments allocated yet.</li>
                )}
                {voucher.allocationsReceived.map((a) => (
                  <li key={a.id} className="text-text">
                    {voucher.currency.code} {a.amount.toString()} ←{" "}
                    <a
                      href={`/accounts/vouchers/${slugFromJtmCode(a.paymentVoucher.jtmCode)}/${a.paymentVoucher.id}`}
                      className="text-accent hover:underline"
                    >
                      {a.paymentVoucher.voucherNo}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {voucher.glEntries.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase text-text-faint">GL Entries</div>
              <table className="w-full max-w-md text-left text-sm">
                <thead className="text-text-faint">
                  <tr>
                    <th className="px-2 py-1">Account</th>
                    <th className="px-2 py-1">Debit</th>
                    <th className="px-2 py-1">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {voucher.glEntries.map((e) => (
                    <tr key={e.id} className="border-t border-border-soft text-text">
                      <td className="px-2 py-1">
                        {e.account.code} — {e.account.name}
                      </td>
                      <td className="px-2 py-1">{Number(e.debit) > 0 ? e.debit.toString() : ""}</td>
                      <td className="px-2 py-1">{Number(e.credit) > 0 ? e.credit.toString() : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <ChangeStatusForm action={boundChangeStatus} currentStatus={voucher.status} />
        </div>
        <RecordSidebar entityType="Voucher" entityId={voucher.id} pathname={pathname} />
      </div>
    </div>
  );
}
