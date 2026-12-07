import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { VOUCHER_TYPE_LABELS, slugFromJtmCode } from "@/lib/documents/voucherTypes";
import { ORG_CATEGORIES } from "@/lib/masters/orgCategories";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { JtmCode, OrgCategory, Prisma, VoucherStatus } from "@/generated/prisma/client";

const VOUCHER_TYPES: JtmCode[] = ["SALES_INVOICE", "PURCHASE_INVOICE", "RECEIPT_VOUCHER", "PAYMENT_VOUCHER"];

// 04 Reports-Sales "Salespersonwise Voucher Report": same 33-column
// shape as AC1's All Vouchers list (confirmed elsewhere this session)
// plus Salesperson/Salesperson Branch, but spans every voucher type at
// once via a Voucher Type filter rather than being scoped to one type
// by route.
export default async function SalespersonwiseVoucherReportPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const controllingBranchId = param(sp, "controllingBranchId");
  const voucherType = param(sp, "voucherType");
  const orgId = param(sp, "orgId");
  const status = param(sp, "status");
  const createdById = param(sp, "createdById");
  const salesPersonId = param(sp, "salesPersonId");
  const voucherNo = param(sp, "voucherNo");
  const shipmentNo = param(sp, "shipmentNo");
  const book = param(sp, "book");
  const narration = param(sp, "narration");
  const coaId = param(sp, "coaId");
  const category = param(sp, "category");

  const [branches, orgs, users, accounts] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.chartOfAccount.findMany({ where: { companyId: session.companyId }, orderBy: { code: "asc" } }),
  ]);

  const where: Prisma.VoucherWhereInput = {
    companyId: session.companyId,
    voucherDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(controllingBranchId ? { controllingBranchId } : {}),
    ...(voucherType ? { jtmCode: voucherType as JtmCode } : {}),
    ...(orgId ? { orgId } : {}),
    ...(status ? { status: status as VoucherStatus } : {}),
    ...(createdById ? { createdById } : {}),
    ...(salesPersonId ? { booking: { salesPersonId } } : {}),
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

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "voucherType", label: "Voucher Type", options: VOUCHER_TYPES.map((t) => ({ value: t, label: VOUCHER_TYPE_LABELS[t] })) },
    { type: "select", name: "orgId", label: "Account", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["CREATED", "APPROVED", "POSTED", "CANCELLED"].map((s) => ({ value: s, label: s })),
    },
    { type: "text", name: "voucherNo", label: "Voucher No." },
    { type: "text", name: "shipmentNo", label: "Shipment No." },
    { type: "text", name: "book", label: "Book" },
    { type: "text", name: "narration", label: "Narration" },
    { type: "select", name: "coaId", label: "COA", options: accounts.map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` })) },
    { type: "select", name: "category", label: "Category", options: ORG_CATEGORIES.map((c) => ({ value: c, label: c.replaceAll("_", " ") })) },
    { type: "select", name: "createdById", label: "Created By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "controllingBranchId", label: "Controlling Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
  ];

  function money(v: Prisma.Decimal | number | null | undefined) {
    if (v === null || v === undefined) return "—";
    return Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Salespersonwise Voucher Report</h1>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          branchId,
          voucherType,
          orgId,
          status,
          voucherNo,
          createdById,
          salesPersonId,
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
          { key: "voucherNo", label: "Voucher No." },
          { key: "acName", label: "A/C Name" },
          { key: "controllingBranch", label: "Controlling Branch" },
          { key: "jobNo", label: "Job No." },
          { key: "salesperson", label: "Salesperson" },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "status", label: "Status" },
          { key: "receivedFromPaidTo", label: "Received From /Paid To" },
          { key: "currency", label: "Currency" },
          { key: "exRate", label: "Ex.Rate", align: "right" },
          { key: "vAmountInr", label: "V.Amount (INR)", align: "right" },
          { key: "vfcyAmount", label: "V.FCY Amount", align: "right" },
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
          { key: "glDate", label: "G/L Date" },
          { key: "paymentMode", label: "Payment Mode" },
          { key: "chequeRefNo", label: "Cheque/Ref No" },
          { key: "chequeRefDate", label: "Cheque Ref Date" },
          { key: "updatedBy", label: "Updated By" },
          { key: "updatedDate", label: "Updated Date" },
          { key: "salesPersonBranch", label: "Salesperson Branch" },
          { key: "date", label: "Date" },
          { key: "branch", label: "Branch" },
        ]}
        rows={vouchers.map((v): SearchableRow => {
          const b = v.booking;
          const slug = slugFromJtmCode(v.jtmCode);
          return {
            key: v.id,
            search: [v.voucherNo, v.org.name, v.currency.code, v.status, b?.jobNo, b?.shipmentNo].filter(Boolean).join(" "),
            cells: {
              voucherNo: (
                <Link href={`/accounts/vouchers/${slug}/${v.id}`} className="text-accent hover:underline">
                  {v.voucherNo}
                </Link>
              ),
              acName: v.org.name,
              controllingBranch: <span className="text-text-dim">{v.controllingBranch?.name ?? "—"}</span>,
              jobNo: <span className="text-text-dim">{b?.jobNo ?? "—"}</span>,
              salesperson: <span className="text-text-dim">{b?.salesPerson?.displayName ?? "—"}</span>,
              shipmentNo: <span className="text-text-dim">{b?.shipmentNo ?? "—"}</span>,
              status: <span className="text-text-dim">{v.status}</span>,
              receivedFromPaidTo: <span className="text-text-dim">{v.receivedFromPaidTo ?? "—"}</span>,
              currency: <span className="text-text-dim">{v.currency.code}</span>,
              exRate: <span className="text-text-dim">{v.exRate ? Number(v.exRate).toFixed(4) : "—"}</span>,
              vAmountInr: <span className="text-text-dim">{money(v.amount)}</span>,
              vfcyAmount: <span className="text-text-dim">{money(v.fcyAmount)}</span>,
              fcyDrAmount: <span className="text-text-dim">{money(v.fcyAmount)}</span>,
              fcyCrAmount: <span className="text-text-dim">{money(v.fcyAmount)}</span>,
              drAmountInr: <span className="text-text-dim">{money(v.amount)}</span>,
              crAmountInr: <span className="text-text-dim">{money(v.amount)}</span>,
              period: <span className="text-text-dim">{v.period ?? "—"}</span>,
              type: <span className="text-text-dim">{VOUCHER_TYPE_LABELS[v.jtmCode]}</span>,
              book: <span className="text-text-dim">{v.book ?? "—"}</span>,
              coa: <span className="text-text-dim">{v.coa?.name ?? "—"}</span>,
              refNo: <span className="text-text-dim">{v.refNo ?? "—"}</span>,
              refDate: <span className="text-text-dim">{v.refDate ? v.refDate.toLocaleDateString() : "—"}</span>,
              narration: <span className="text-text-dim">{v.remarks ?? "—"}</span>,
              createdBy: <span className="text-text-dim">{v.createdBy?.username ?? "—"}</span>,
              createdDate: <span className="text-text-dim">{v.createdAt.toLocaleString()}</span>,
              glDate: <span className="text-text-dim">{v.glDate ? v.glDate.toLocaleDateString() : "—"}</span>,
              paymentMode: <span className="text-text-dim">{v.paymentMode ?? "—"}</span>,
              chequeRefNo: <span className="text-text-dim">{v.chequeRefNo ?? "—"}</span>,
              chequeRefDate: <span className="text-text-dim">{v.chequeRefDate ? v.chequeRefDate.toLocaleDateString() : "—"}</span>,
              updatedBy: <span className="text-text-dim">{v.updatedBy?.username ?? "—"}</span>,
              updatedDate: <span className="text-text-dim">{v.updatedAt.toLocaleString()}</span>,
              salesPersonBranch: <span className="text-text-dim">{b?.salesPerson?.defaultBranch?.name ?? "—"}</span>,
              date: <span className="text-text-dim">{v.voucherDate.toLocaleDateString()}</span>,
              branch: <span className="text-text-dim">{v.branch.name}</span>,
            },
          };
        })}
        emptyMessage="No vouchers match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
