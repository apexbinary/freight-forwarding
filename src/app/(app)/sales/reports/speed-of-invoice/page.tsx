import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04 Reports-Sales "Speed of Invoice": time between job posting and
// invoice raised. One row per POSTED/CREATED sales invoice voucher
// linked to a job.
export default async function SpeedOfInvoicePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const salesPersonId = param(sp, "salesPersonId");

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const bookingFilter: Prisma.BookingWhereInput = {
    jobNo: { not: null },
    ...(salesPersonId ? { salesPersonId } : {}),
  };

  const vouchers = await prisma.voucher.findMany({
    where: {
      companyId: session.companyId,
      jtmCode: "SALES_INVOICE",
      voucherDate: { gte: from, lte: to },
      booking: bookingFilter,
    },
    include: { booking: { include: { salesPerson: true } } },
    orderBy: { voucherDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  const rows: SearchableRow[] = vouchers
    .filter((v) => v.booking?.jobDate)
    .map((v) => {
      const b = v.booking!;
      const diffDays = Math.round((v.voucherDate.getTime() - b.jobDate!.getTime()) / 86400000);
      return {
        key: v.id,
        search: [v.voucherNo, b.jobNo, b.salesPerson?.displayName].filter(Boolean).join(" "),
        cells: {
          salesperson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
          invoiceNo: (
            <Link href={`/accounts/vouchers/sales-invoice/${v.id}`} className="text-accent hover:underline">
              {v.voucherNo}
            </Link>
          ),
          report: (
            <Link href={`/accounts/vouchers/sales-invoice/${v.id}`} className="text-accent hover:underline">
              Report
            </Link>
          ),
          invoiceDate: <span className="text-text-dim">{v.voucherDate.toLocaleDateString()}</span>,
          jobDate: <span className="text-text-dim">{b.jobDate!.toLocaleDateString()}</span>,
          differentInDays: <span className="text-text-dim">{diffDays}</span>,
          jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
        },
      };
    });

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Speed of Invoice</h1>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), salesPersonId }}
      />

      <SearchableTable
        columns={[
          { key: "salesperson", label: "Salesperson" },
          { key: "invoiceNo", label: "Invoice No" },
          { key: "report", label: "Report" },
          { key: "invoiceDate", label: "Invoice Date" },
          { key: "jobDate", label: "Job Date" },
          { key: "differentInDays", label: "Different In Days", align: "right" },
          { key: "jobNo", label: "Job No" },
        ]}
        rows={rows}
        emptyMessage="No invoices match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
