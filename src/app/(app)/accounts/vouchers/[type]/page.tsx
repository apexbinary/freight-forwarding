import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { jtmCodeFromSlug, VOUCHER_TYPE_LABELS, INVOICE_TYPES } from "@/lib/documents/voucherTypes";
import { ORG_CATEGORIES } from "@/lib/masters/orgCategories";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { OrgCategory, Prisma, VoucherStatus } from "@/generated/prisma/client";
import { VoucherFormModal } from "@/components/accounts/VoucherFormModal";
import { createSimpleVoucher, createInvoiceVoucher } from "../../actions";

// 04 AC1 "All Vouchers": one row per voucher (not per GL line). Dr/Cr and
// their FCY equivalents all equalled the voucher's own total amount across
// every confirmed sample row (a balanced double-entry voucher always has
// total Dr = total Cr), so this reuses Voucher.amount/.fcyAmount directly
// rather than aggregating GLEntry lines.
export default async function VoucherListPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { type } = await params;
  const jtmCode = jtmCodeFromSlug(type);
  if (!jtmCode) notFound();

  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const controllingBranchId = param(sp, "controllingBranchId");
  const orgId = param(sp, "orgId");
  const status = param(sp, "status");
  const createdById = param(sp, "createdById");
  const voucherNo = param(sp, "voucherNo");
  const shipmentNo = param(sp, "shipmentNo");
  const book = param(sp, "book");
  const narration = param(sp, "narration");
  const coaId = param(sp, "coaId");
  const category = param(sp, "category");
  const initialBookingId = param(sp, "bookingId");

  const [branches, orgs, users, accounts, allCurrencies] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.chartOfAccount.findMany({ where: { companyId: session.companyId }, orderBy: { code: "asc" } }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
  ]);

  const where: Prisma.VoucherWhereInput = {
    companyId: session.companyId,
    jtmCode,
    voucherDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(controllingBranchId ? { controllingBranchId } : {}),
    ...(orgId ? { orgId } : {}),
    ...(status ? { status: status as VoucherStatus } : {}),
    ...(createdById ? { createdById } : {}),
    ...(voucherNo ? { voucherNo: { contains: voucherNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { booking: { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } } : {}),
    ...(book ? { book: { contains: book, mode: "insensitive" } } : {}),
    ...(narration ? { remarks: { contains: narration, mode: "insensitive" } } : {}),
    ...(coaId ? { coaId } : {}),
    ...(category ? { org: { categories: { some: { category: category as OrgCategory } } } } : {}),
  };

  const vouchers = await prisma.voucher.findMany({
    where,
    include: {
      org: { include: { categories: true } },
      currency: true,
      branch: true,
      controllingBranch: true,
      createdBy: true,
      updatedBy: true,
      coa: true,
      booking: { include: { salesPerson: { include: { defaultBranch: true } } } },
    },
    orderBy: { voucherDate: "desc" },
  });

  const label = VOUCHER_TYPE_LABELS[jtmCode];
  const isInvoice = INVOICE_TYPES.includes(jtmCode);
  const sideField = jtmCode === "SALES_INVOICE" ? "saleVoucherId" : "costVoucherId";
  const rateField = jtmCode === "SALES_INVOICE" ? "saleRate" : "costRate";

  const [modalBookings, uninvoicedCharges, vendors] = isInvoice
    ? await Promise.all([
        prisma.booking.findMany({
          where: { companyId: session.companyId },
          include: { clientOrg: true },
          orderBy: { enquiryDate: "desc" },
        }),
        prisma.bookingCharge.findMany({
          where: { booking: { companyId: session.companyId }, [sideField]: null },
          include: { chargeMaster: true, currency: true },
        }),
        jtmCode === "PURCHASE_INVOICE"
          ? prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } })
          : Promise.resolve([]),
      ])
    : [[], [], []];

  const chargesByBooking: Record<string, { id: string; label: string; currencyCode: string; qty: string; rate: string }[]> = {};
  for (const c of uninvoicedCharges) {
    (chargesByBooking[c.bookingId] ??= []).push({
      id: c.id,
      label: c.chargeMaster.name,
      currencyCode: c.currency.code,
      qty: c.qty.toString(),
      rate: (rateField === "saleRate" ? c.saleRate : c.costRate).toString(),
    });
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "orgId", label: "Account", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["CREATED", "APPROVED", "POSTED", "CANCELLED"].map((s) => ({ value: s, label: s })),
    },
    { type: "text", name: "voucherNo", label: "Voucher No" },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
    { type: "text", name: "book", label: "Book" },
    { type: "text", name: "narration", label: "Narration" },
    { type: "select", name: "coaId", label: "COA", options: accounts.map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` })) },
    { type: "select", name: "category", label: "Category", options: ORG_CATEGORIES.map((c) => ({ value: c, label: c.replaceAll("_", " ") })) },
    { type: "select", name: "createdById", label: "Created By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "controllingBranchId", label: "Controlling Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
  ];

  function money(v: Prisma.Decimal | number | null | undefined) {
    if (v === null || v === undefined) return "—";
    return Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">{label}</h1>
        <VoucherFormModal
          label={label}
          isInvoice={isInvoice}
          rateField={isInvoice ? (rateField as "saleRate" | "costRate") : undefined}
          simpleAction={isInvoice ? undefined : createSimpleVoucher.bind(null, jtmCode)}
          invoiceAction={isInvoice ? createInvoiceVoucher.bind(null, jtmCode) : undefined}
          organizations={orgs.map((o) => ({ value: o.id, label: o.name }))}
          currencies={allCurrencies.map((c) => ({ value: c.id, label: c.code }))}
          bookings={modalBookings.map((b) => ({ id: b.id, label: `${b.enquiryNo} — ${b.clientOrg.name}` }))}
          chargesByBooking={chargesByBooking}
          vendors={jtmCode === "PURCHASE_INVOICE" ? vendors.map((v) => ({ value: v.id, label: v.name })) : undefined}
          initialBookingId={initialBookingId ?? undefined}
        />
      </div>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          branchId,
          orgId,
          status,
          voucherNo,
          createdById,
          shipmentNo,
          book,
          narration,
          coaId,
          category,
          controllingBranchId,
        }}
      />

      <SearchableTable
        columns={[
          { key: "link", label: "" },
          { key: "voucherNo", label: "Voucher No" },
          { key: "date", label: "Date" },
          { key: "branch", label: "Branch" },
          { key: "acName", label: "A/C Name" },
          { key: "controllingBranch", label: "Controlling Branch" },
          { key: "report", label: "Report" },
          { key: "jobNo", label: "Job No" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "status", label: "Status" },
          { key: "glDate", label: "G/L Date" },
          { key: "receivedFromPaidTo", label: "Received From / Paid To" },
          { key: "currency", label: "Currency" },
          { key: "vfcyAmount", label: "V.FCY Amount", align: "right" },
          { key: "vAmountInr", label: "V.Amount (INR)", align: "right" },
          { key: "fcyDrAmount", label: "FCY Dr Amount", align: "right" },
          { key: "fcyCrAmount", label: "FCY Cr Amount", align: "right" },
          { key: "drAmountInr", label: "Dr Amount (INR)", align: "right" },
          { key: "crAmountInr", label: "Cr Amount (INR)", align: "right" },
          { key: "period", label: "Period" },
          { key: "type", label: "Type" },
          { key: "book", label: "Book" },
          { key: "coa", label: "COA" },
          { key: "refNo", label: "Ref. No." },
          { key: "refDate", label: "Ref. Date" },
          { key: "narration", label: "Narration" },
          { key: "createdBy", label: "Created By" },
          { key: "createdDate", label: "Created Date" },
          { key: "paymentMode", label: "Payment Mode" },
          { key: "chequeRefNo", label: "Cheque/Ref No" },
          { key: "chequeRefDate", label: "Cheque Ref Date" },
          { key: "updatedBy", label: "Updated By" },
          { key: "updatedDate", label: "Updated Date" },
          { key: "exRate", label: "Ex. Rate", align: "right" },
          { key: "category", label: "Category" },
          { key: "irnNo", label: "IRN No" },
          { key: "reversalNote", label: "Reversal Note" },
          { key: "createdUserName", label: "Created User Name" },
          { key: "vatInvoiceNo", label: "VAT Invoice No." },
          { key: "vatInvoiceDate", label: "VAT Invoice Date" },
          { key: "jobDate", label: "Job Date" },
          { key: "salesPerson", label: "Sales Person" },
          { key: "salesPersonBranch", label: "Sales Person Branch" },
          { key: "mblNo", label: "MBL / MAWB No." },
          { key: "hblNo", label: "HBL / HAWB No." },
        ]}
        rows={vouchers.map((v): SearchableRow => {
          const b = v.booking;
          const categoryLabel = v.org.categories.map((c) => c.category).join(":");
          return {
            key: v.id,
            search: [v.voucherNo, v.org.name, v.currency.code, v.status, b?.jobNo, b?.shipmentNo].filter(Boolean).join(" "),
            cells: {
              link: (
                <Link href={`/accounts/vouchers/${type}/${v.id}`} className="text-accent hover:underline">
                  Edit
                </Link>
              ),
              voucherNo: (
                <Link href={`/accounts/vouchers/${type}/${v.id}`} className="text-accent hover:underline">
                  {v.voucherNo}
                </Link>
              ),
              date: <span className="text-text-dim">{v.voucherDate.toLocaleDateString()}</span>,
              branch: <span className="text-text-dim">{v.branch.name}</span>,
              acName: v.org.name,
              controllingBranch: <span className="text-text-dim">{v.controllingBranch?.name ?? "—"}</span>,
              report: (
                <Link href={`/accounts/vouchers/${type}/${v.id}`} className="text-accent hover:underline">
                  Report
                </Link>
              ),
              jobNo: <span className="text-text-dim">{b?.jobNo ?? "—"}</span>,
              shipmentNo: <span className="text-text-dim">{b?.shipmentNo ?? "—"}</span>,
              status: <span className="text-text-dim">{v.status}</span>,
              glDate: <span className="text-text-dim">{v.glDate ? v.glDate.toLocaleDateString() : "—"}</span>,
              receivedFromPaidTo: <span className="text-text-dim">{v.receivedFromPaidTo ?? "—"}</span>,
              currency: <span className="text-text-dim">{v.currency.code}</span>,
              vfcyAmount: <span className="text-text-dim">{money(v.fcyAmount)}</span>,
              vAmountInr: <span className="text-text-dim">{money(v.amount)}</span>,
              fcyDrAmount: <span className="text-text-dim">{money(v.fcyAmount)}</span>,
              fcyCrAmount: <span className="text-text-dim">{money(v.fcyAmount)}</span>,
              drAmountInr: <span className="text-text-dim">{money(v.amount)}</span>,
              crAmountInr: <span className="text-text-dim">{money(v.amount)}</span>,
              period: <span className="text-text-dim">{v.period ?? "—"}</span>,
              type: <span className="text-text-dim">{label}</span>,
              book: <span className="text-text-dim">{v.book ?? "—"}</span>,
              coa: <span className="text-text-dim">{v.coa?.name ?? "—"}</span>,
              refNo: <span className="text-text-dim">{v.refNo ?? "—"}</span>,
              refDate: <span className="text-text-dim">{v.refDate ? v.refDate.toLocaleDateString() : "—"}</span>,
              narration: <span className="text-text-dim">{v.remarks ?? "—"}</span>,
              createdBy: <span className="text-text-dim">{v.createdBy?.username ?? "—"}</span>,
              createdDate: <span className="text-text-dim">{v.createdAt.toLocaleString()}</span>,
              paymentMode: <span className="text-text-dim">{v.paymentMode ?? "—"}</span>,
              chequeRefNo: <span className="text-text-dim">{v.chequeRefNo ?? "—"}</span>,
              chequeRefDate: <span className="text-text-dim">{v.chequeRefDate ? v.chequeRefDate.toLocaleDateString() : "—"}</span>,
              updatedBy: <span className="text-text-dim">{v.updatedBy?.username ?? "—"}</span>,
              updatedDate: <span className="text-text-dim">{v.updatedAt.toLocaleString()}</span>,
              exRate: <span className="text-text-dim">{v.exRate ? Number(v.exRate).toFixed(4) : "—"}</span>,
              category: <span className="text-text-dim">{categoryLabel || "—"}</span>,
              irnNo: <span className="text-text-dim">{v.irnNo ?? "—"}</span>,
              reversalNote: <span className="text-text-dim">{v.reversalNote ?? "—"}</span>,
              createdUserName: <span className="text-text-dim">{v.createdBy?.displayName ?? "—"}</span>,
              vatInvoiceNo: <span className="text-text-dim">{v.vatInvoiceNo ?? "—"}</span>,
              vatInvoiceDate: <span className="text-text-dim">{v.vatInvoiceDate ? v.vatInvoiceDate.toLocaleDateString() : "—"}</span>,
              jobDate: <span className="text-text-dim">{b?.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              salesPerson: <span className="text-text-dim">{b?.salesPerson?.displayName ?? "—"}</span>,
              salesPersonBranch: <span className="text-text-dim">{b?.salesPerson?.defaultBranch?.name ?? "—"}</span>,
              mblNo: <span className="text-text-dim">{b?.mblNo ?? "—"}</span>,
              hblNo: <span className="text-text-dim">{b?.hblNo ?? "—"}</span>,
            },
          };
        })}
        emptyMessage={`No ${label.toLowerCase()}s match this filter — try widening the date range.`}
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
