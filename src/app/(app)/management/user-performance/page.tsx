import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";

// 04 M4 "User wise performance": per-user activity counts over a date
// range. Each metric anchors on the stage-relevant date (enquiryDate for
// Enquiries/Organizations, shipmentDate for Shipments, jobDate for Jobs,
// quoteDate for Quotes, voucherDate for Vouchers, callDate for Call
// Sheet) since one Booking row can reach each stage at a different time.
export default async function UserWisePerformancePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const fromParam = param(sp, "from");
  const toParam = param(sp, "to");

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const from = fromParam ? new Date(fromParam) : defaultFrom;
  const to = toParam ? new Date(`${toParam}T23:59:59.999`) : now;

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const [enquiryBookings, shipmentBookings, jobBookings, quotations, vouchers, callSheets] = await Promise.all([
    prisma.booking.findMany({
      where: { companyId: session.companyId, enquiryDate: { gte: from, lte: to } },
      select: { createdById: true, clientOrgId: true },
    }),
    prisma.booking.groupBy({
      by: ["createdById"],
      where: { companyId: session.companyId, shipmentNo: { not: null }, shipmentDate: { gte: from, lte: to } },
      _count: { _all: true },
    }),
    prisma.booking.groupBy({
      by: ["createdById"],
      where: { companyId: session.companyId, jobNo: { not: null }, jobDate: { gte: from, lte: to } },
      _count: { _all: true },
    }),
    prisma.quotation.groupBy({
      by: ["createdById"],
      where: { companyId: session.companyId, quoteDate: { gte: from, lte: to } },
      _count: { _all: true },
    }),
    prisma.voucher.groupBy({
      by: ["createdById"],
      where: { companyId: session.companyId, voucherDate: { gte: from, lte: to } },
      _count: { _all: true },
    }),
    prisma.salesCallSheet.groupBy({
      by: ["salesPersonId"],
      where: { companyId: session.companyId, callDate: { gte: from, lte: to } },
      _count: { _all: true },
    }),
  ]);

  const enquiriesByUser = new Map<string, number>();
  const orgsByUser = new Map<string, Set<string>>();
  for (const b of enquiryBookings) {
    if (!b.createdById) continue;
    enquiriesByUser.set(b.createdById, (enquiriesByUser.get(b.createdById) ?? 0) + 1);
    if (!orgsByUser.has(b.createdById)) orgsByUser.set(b.createdById, new Set());
    orgsByUser.get(b.createdById)!.add(b.clientOrgId);
  }
  const shipmentsByUser = new Map(shipmentBookings.filter((r) => r.createdById).map((r) => [r.createdById as string, r._count._all]));
  const jobsByUser = new Map(jobBookings.filter((r) => r.createdById).map((r) => [r.createdById as string, r._count._all]));
  const quotesByUser = new Map(quotations.filter((r) => r.createdById).map((r) => [r.createdById as string, r._count._all]));
  const vouchersByUser = new Map(vouchers.filter((r) => r.createdById).map((r) => [r.createdById as string, r._count._all]));
  const callSheetsByUser = new Map(callSheets.map((r) => [r.salesPersonId, r._count._all]));

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
  ];

  const rows: SearchableRow[] = users.map((u) => ({
    key: u.id,
    search: u.displayName,
    cells: {
      userName: u.displayName,
      organizations: <span className="text-text-dim">{orgsByUser.get(u.id)?.size ?? 0}</span>,
      enquiries: <span className="text-text-dim">{enquiriesByUser.get(u.id) ?? 0}</span>,
      quotes: <span className="text-text-dim">{quotesByUser.get(u.id) ?? 0}</span>,
      shipments: <span className="text-text-dim">{shipmentsByUser.get(u.id) ?? 0}</span>,
      jobs: <span className="text-text-dim">{jobsByUser.get(u.id) ?? 0}</span>,
      vouchers: <span className="text-text-dim">{vouchersByUser.get(u.id) ?? 0}</span>,
      callSheet: <span className="text-text-dim">{callSheetsByUser.get(u.id) ?? 0}</span>,
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">User wise performance</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ from: fromParam, to: toParam }} />

      <SearchableTable
        columns={[
          { key: "userName", label: "User Name" },
          { key: "organizations", label: "Organizations", align: "right" },
          { key: "enquiries", label: "Enquiries", align: "right" },
          { key: "quotes", label: "Quotes", align: "right" },
          { key: "shipments", label: "Shipments", align: "right" },
          { key: "jobs", label: "Jobs", align: "right" },
          { key: "vouchers", label: "Vouchers", align: "right" },
          { key: "callSheet", label: "Call Sheet", align: "right" },
        ]}
        rows={rows}
        emptyMessage="No users yet."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
