import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { jtmCodeFromSlug, VOUCHER_TYPE_LABELS, INVOICE_TYPES } from "@/lib/documents/voucherTypes";
import { createInvoiceVoucher, createSimpleVoucher } from "../../../actions";
import { InvoiceChargePicker } from "@/components/accounts/InvoiceChargePicker";
import { SimpleVoucherForm } from "@/components/accounts/SimpleVoucherForm";

export default async function NewVoucherPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<{ bookingId?: string }>;
}) {
  const { type } = await params;
  const { bookingId } = await searchParams;
  const jtmCode = jtmCodeFromSlug(type);
  if (!jtmCode) notFound();

  const session = await getSession();
  if (!session) return null;

  const label = VOUCHER_TYPE_LABELS[jtmCode];
  const isInvoice = INVOICE_TYPES.includes(jtmCode);

  if (!isInvoice) {
    const [organizations, currencies] = await Promise.all([
      prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
      prisma.currency.findMany({ orderBy: { code: "asc" } }),
    ]);

    return (
      <div>
        <h1 className="mb-4 text-lg font-semibold text-text">Create {label}</h1>
        <SimpleVoucherForm
          action={createSimpleVoucher.bind(null, jtmCode)}
          organizations={organizations.map((o) => ({ value: o.id, label: o.name }))}
          currencies={currencies.map((c) => ({ value: c.id, label: c.code }))}
        />
      </div>
    );
  }

  const sideField = jtmCode === "SALES_INVOICE" ? "saleVoucherId" : "costVoucherId";
  const rateField = jtmCode === "SALES_INVOICE" ? "saleRate" : "costRate";

  if (!bookingId) {
    const bookings = await prisma.booking.findMany({
      where: { companyId: session.companyId },
      include: { clientOrg: true },
      orderBy: { enquiryDate: "desc" },
    });

    return (
      <div>
        <h1 className="mb-4 text-lg font-semibold text-text">Create {label}</h1>
        <form className="flex max-w-xl gap-2">
          <select name="bookingId" required defaultValue="" className="flex-1">
            <option value="" disabled>
              Select a booking…
            </option>
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.enquiryNo} — {b.clientOrg.name}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
            Next
          </button>
        </form>
      </div>
    );
  }

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, companyId: session.companyId },
    include: { clientOrg: true },
  });
  if (!booking) notFound();

  const [charges, currencies, vendors] = await Promise.all([
    prisma.bookingCharge.findMany({
      where: { bookingId, [sideField]: null },
      include: { chargeMaster: true, currency: true },
    }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
    jtmCode === "PURCHASE_INVOICE"
      ? prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } })
      : Promise.resolve([]),
  ]);

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Create {label}</h1>
      <p className="mb-4 text-sm text-text-dim">
        {booking.enquiryNo} — {booking.clientOrg.name}
      </p>
      <InvoiceChargePicker
        action={createInvoiceVoucher.bind(null, jtmCode)}
        bookingId={booking.id}
        rateField={rateField}
        charges={charges.map((c) => ({
          id: c.id,
          label: c.chargeMaster.name,
          currencyCode: c.currency.code,
          qty: c.qty.toString(),
          rate: (rateField === "saleRate" ? c.saleRate : c.costRate).toString(),
        }))}
        currencies={currencies.map((c) => ({ value: c.id, label: c.code }))}
        vendors={jtmCode === "PURCHASE_INVOICE" ? vendors.map((v) => ({ value: v.id, label: v.name })) : undefined}
      />
    </div>
  );
}
