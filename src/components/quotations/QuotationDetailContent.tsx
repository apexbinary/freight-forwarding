import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { RecordSidebar } from "@/components/RecordSidebar";
import { changeQuotationStatus } from "@/app/(app)/quotations/actions";

export async function QuotationDetailContent({ id, showBackLink = true }: { id: string; showBackLink?: boolean }) {
  const session = await getSession();
  if (!session) notFound();

  const quotation = await prisma.quotation.findFirst({
    where: { id, companyId: session.companyId },
    include: {
      booking: {
        include: {
          clientOrg: true,
          pol: true,
          pod: true,
          charges: { include: { chargeMaster: true, currency: true } },
        },
      },
    },
  });
  if (!quotation) notFound();

  const boundChangeStatus = changeQuotationStatus.bind(null, quotation.id);

  const totalsByCurrency = new Map<string, number>();
  for (const c of quotation.booking.charges) {
    const amount = Number(c.qty) * Number(c.saleRate);
    totalsByCurrency.set(c.currency.code, (totalsByCurrency.get(c.currency.code) ?? 0) + amount);
  }

  return (
    <div>
      <DetailHeader
        title={quotation.quoteNo}
        subtitle={quotation.booking.clientOrg.name}
        backHref="/quotations/list"
        showBackLink={showBackLink}
      />

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1 space-y-4">
          <div className="grid max-w-xl grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-text-faint">Enquiry No</div>
              <div className="text-text">
                <Link href={`/bookings/${quotation.booking.id}`} className="text-accent hover:underline">
                  {quotation.booking.enquiryNo}
                </Link>
              </div>
            </div>
            <div>
              <div className="text-text-faint">Quote Date</div>
              <div className="text-text">{quotation.quoteDate.toLocaleDateString()}</div>
            </div>
            <div>
              <div className="text-text-faint">POL</div>
              <div className="text-text">{quotation.booking.pol?.code ?? "—"}</div>
            </div>
            <div>
              <div className="text-text-faint">POD</div>
              <div className="text-text">{quotation.booking.pod?.code ?? "—"}</div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium text-text">Charge Details</h3>
            <table className="w-full max-w-2xl text-left text-sm">
              <thead className="text-text-faint">
                <tr>
                  <th className="px-2 py-1">Charge</th>
                  <th className="px-2 py-1">Ccy</th>
                  <th className="px-2 py-1">Qty</th>
                  <th className="px-2 py-1">Rate</th>
                  <th className="px-2 py-1">Amount</th>
                </tr>
              </thead>
              <tbody>
                {quotation.booking.charges.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-4 text-text-faint">
                      No charges on this quote.
                    </td>
                  </tr>
                )}
                {quotation.booking.charges.map((c) => (
                  <tr key={c.id} className="border-t border-border-soft text-text">
                    <td className="px-2 py-1">{c.chargeMaster.name}</td>
                    <td className="px-2 py-1">{c.currency.code}</td>
                    <td className="px-2 py-1">{c.qty.toString()}</td>
                    <td className="px-2 py-1">{c.saleRate.toString()}</td>
                    <td className="px-2 py-1">{(Number(c.qty) * Number(c.saleRate)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              {totalsByCurrency.size > 0 && (
                <tfoot>
                  {Array.from(totalsByCurrency.entries()).map(([currencyCode, total]) => (
                    <tr key={currencyCode} className="border-t border-border font-medium text-text">
                      <td className="px-2 py-1" colSpan={4}>
                        Total ({currencyCode})
                      </td>
                      <td className="px-2 py-1">{total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tfoot>
              )}
            </table>
          </div>

          <form action={boundChangeStatus} className="flex items-end gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-text-dim">Change Status</label>
              <select name="status" defaultValue={quotation.status}>
                <option value="CREATED">Created</option>
                <option value="CONFIRMED">Confirmed</option>
              </select>
            </div>
            <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
              Update
            </button>
          </form>
        </div>
        <RecordSidebar
          entityType="Quotation"
          entityId={quotation.id}
          pathname={`/quotations/list/${quotation.id}`}
        />
      </div>
    </div>
  );
}
