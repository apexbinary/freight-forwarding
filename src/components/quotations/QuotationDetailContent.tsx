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
    include: { booking: { include: { clientOrg: true, pol: true, pod: true } } },
  });
  if (!quotation) notFound();

  const boundChangeStatus = changeQuotationStatus.bind(null, quotation.id);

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
