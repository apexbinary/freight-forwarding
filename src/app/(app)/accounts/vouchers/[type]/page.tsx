import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { jtmCodeFromSlug, VOUCHER_TYPE_LABELS } from "@/lib/documents/voucherTypes";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma, VoucherStatus } from "@/generated/prisma/client";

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
  const orgId = param(sp, "orgId");
  const status = param(sp, "status");
  const createdById = param(sp, "createdById");
  const voucherNo = param(sp, "voucherNo");

  const [branches, orgs, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.VoucherWhereInput = {
    companyId: session.companyId,
    jtmCode,
    voucherDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(orgId ? { orgId } : {}),
    ...(status ? { status: status as VoucherStatus } : {}),
    ...(createdById ? { createdById } : {}),
    ...(voucherNo ? { voucherNo: { contains: voucherNo, mode: "insensitive" } } : {}),
  };

  const vouchers = await prisma.voucher.findMany({
    where,
    include: { org: true, currency: true, branch: true, createdBy: true },
    orderBy: { voucherDate: "desc" },
  });

  const label = VOUCHER_TYPE_LABELS[jtmCode];

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "orgId", label: "Organization", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["CREATED", "APPROVED", "POSTED", "CANCELLED"].map((s) => ({ value: s, label: s })),
    },
    { type: "text", name: "voucherNo", label: "Voucher No" },
    { type: "select", name: "createdById", label: "Created By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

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
        }}
      />

      <SearchableTable
        columns={[
          { key: "voucherNo", label: "Voucher No" },
          { key: "date", label: "Date" },
          { key: "org", label: "Organization" },
          { key: "branch", label: "Branch" },
          { key: "amount", label: "Amount" },
          { key: "status", label: "Status" },
          { key: "createdBy", label: "Created By" },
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
            branch: <span className="text-text-dim">{v.branch.name}</span>,
            amount: <>{v.currency.code} {v.amount.toString()}</>,
            status: <span className="text-text-dim">{v.status}</span>,
            createdBy: <span className="text-text-dim">{v.createdBy?.displayName ?? "—"}</span>,
          },
        }))}
        emptyMessage={`No ${label.toLowerCase()}s match this filter — try widening the date range.`}
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
