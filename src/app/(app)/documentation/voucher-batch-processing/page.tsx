import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { ORG_CATEGORIES } from "@/lib/masters/orgCategories";
import { bulkChangeVoucherStatus } from "../actions";
import type { Department, JtmCode, OrgCategory, Prisma, VoucherStatus } from "@/generated/prisma/client";

const VOUCHER_TYPES: { value: JtmCode; label: string }[] = [
  { value: "SALES_INVOICE", label: "Invoice" },
  { value: "PURCHASE_INVOICE", label: "Purchase Invoice" },
  { value: "RECEIPT_VOUCHER", label: "Receipt Voucher" },
  { value: "PAYMENT_VOUCHER", label: "Payment Voucher" },
];

const STATUSES: { value: VoucherStatus; label: string }[] = [
  { value: "CREATED", label: "Created" },
  { value: "APPROVED", label: "Approved" },
  { value: "POSTED", label: "Posted" },
  { value: "CANCELLED", label: "Cancelled" },
];

// 04-reference-field-inventory.md D17 "Voucher Batch Processing" — bulk
// status-change in one click. Simplified vocabulary: the reference app's
// Voucher Type list includes Debit/Credit Note, and Current/New Status
// includes "Verified" — this clone's JtmCode/VoucherStatus enums don't model
// those, so the dropdowns here use the real (smaller) enum values instead of
// inventing matching options.
export default async function VoucherBatchProcessingPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");
  const voucherNo = param(sp, "voucherNo");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");
  const branchId = param(sp, "branchId");
  const jtmCode = param(sp, "jtmCode");
  const orgId = param(sp, "orgId");
  const currentStatus = param(sp, "currentStatus");
  const category = param(sp, "category");
  const controllingBranchId = param(sp, "controllingBranchId");
  const createdById = param(sp, "createdById");
  const paymentMode = param(sp, "paymentMode");

  const [branches, orgs, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.VoucherWhereInput = {
    companyId: session.companyId,
    voucherDate: { gte: from, lte: to },
    ...(department ? { booking: { department: department as Department } } : {}),
    ...(voucherNo ? { voucherNo: { contains: voucherNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { booking: { jobNo: { contains: jobNo, mode: "insensitive" } } } : {}),
    ...(shipmentNo ? { booking: { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } } : {}),
    ...(branchId ? { branchId } : {}),
    ...(jtmCode ? { jtmCode: jtmCode as JtmCode } : {}),
    ...(orgId ? { orgId } : {}),
    ...(currentStatus ? { status: currentStatus as VoucherStatus } : {}),
    ...(category ? { org: { categories: { some: { category: category as OrgCategory } } } } : {}),
    ...(controllingBranchId ? { controllingBranchId } : {}),
    ...(createdById ? { createdById } : {}),
    ...(paymentMode ? { paymentMode } : {}),
  };

  const vouchers = await prisma.voucher.findMany({
    where,
    include: { org: true, branch: true, booking: true },
    orderBy: { voucherDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
    { type: "select", name: "jtmCode", label: "Voucher Type", options: VOUCHER_TYPES },
    { type: "text", name: "voucherNo", label: "Voucher No" },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "orgId", label: "A/C Name", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
    { type: "select", name: "currentStatus", label: "Current Status", options: STATUSES },
    { type: "select", name: "category", label: "Category", options: ORG_CATEGORIES.map((c) => ({ value: c, label: c.replaceAll("_", " ") })) },
    { type: "select", name: "controllingBranchId", label: "Controlling Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "paymentMode", label: "Prepaid / Collect", options: [{ value: "Prepaid", label: "Prepaid" }, { value: "Collect", label: "Collect" }] },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Voucher Batch Processing</h1>
      <p className="mb-4 text-sm text-text-dim">Bulk status change from any status to status in a single click.</p>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          department,
          voucherNo,
          jobNo,
          shipmentNo,
          branchId,
          jtmCode,
          orgId,
          currentStatus,
          category,
          controllingBranchId,
          createdById,
          paymentMode,
        }}
      />

      <form action={bulkChangeVoucherStatus}>
        <SearchableTable
          columns={[
            { key: "select", label: "" },
            { key: "voucherNo", label: "Voucher No" },
            { key: "date", label: "Date" },
            { key: "type", label: "Type" },
            { key: "orgName", label: "A/C Name" },
            { key: "branch", label: "Branch" },
            { key: "status", label: "Status" },
            { key: "amount", label: "Amount", align: "right" },
          ]}
          rows={vouchers.map((v): SearchableRow => ({
            key: v.id,
            search: [v.voucherNo, v.org.name].filter(Boolean).join(" "),
            cells: {
              select: <input type="checkbox" name="voucherIds" value={v.id} className="h-4 w-4" />,
              voucherNo: <span className="text-text">{v.voucherNo}</span>,
              date: <span className="text-text-dim">{v.voucherDate.toLocaleDateString()}</span>,
              type: <span className="text-text-dim">{VOUCHER_TYPES.find((t) => t.value === v.jtmCode)?.label ?? v.jtmCode}</span>,
              orgName: v.org.name,
              branch: <span className="text-text-dim">{v.branch.name}</span>,
              status: <span className="text-text-dim">{v.status}</span>,
              amount: <span className="text-text-dim">{Number(v.amount).toLocaleString()}</span>,
            },
          }))}
          emptyMessage="No vouchers match this filter — try widening the date range."
          searchPlaceholder="Refine within these results…"
        />

        <div className="mt-4 flex items-center gap-2">
          <label className="text-xs text-text-dim">New Status</label>
          <select name="newStatus" required defaultValue="">
            <option value="" disabled>
              Select…
            </option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
            Apply New Status
          </button>
        </div>
      </form>
    </div>
  );
}
