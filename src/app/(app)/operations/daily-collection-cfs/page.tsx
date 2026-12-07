import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

function money(v: Prisma.Decimal | number | null | undefined) {
  if (!v) return "—";
  return Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 04 O4 "Daily Collection report - CFS": POSTED Sales Invoice vouchers,
// one row per GL line (Account Name/Dr/Cr differ per line within a
// single voucher).
export default async function DailyCollectionCfsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));

  const entries = await prisma.gLEntry.findMany({
    where: {
      companyId: session.companyId,
      voucher: {
        jtmCode: "SALES_INVOICE",
        status: "POSTED",
        voucherDate: { gte: from, lte: to },
      },
    },
    include: {
      account: true,
      voucher: {
        include: { branch: true, currency: true, createdBy: true, booking: true },
      },
    },
    orderBy: { entryDate: "desc" },
  });

  const fields: FilterFieldDef[] = [];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Daily Collection Report - CFS</h1>
      <p className="mb-4 text-sm text-text-dim">POSTED sales invoice vouchers, one row per GL line.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to") }} />

      <SearchableTable
        columns={[
          { key: "branch", label: "Branch" },
          { key: "voucherNo", label: "Voucher No" },
          { key: "voucherDate", label: "Voucher Date" },
          { key: "glDate", label: "GL Date" },
          { key: "status", label: "Status" },
          { key: "book", label: "Book" },
          { key: "account", label: "Account Name" },
          { key: "currency", label: "Currency" },
          { key: "exRate", label: "Ex-Rate", align: "right" },
          { key: "amount", label: "Amount", align: "right" },
          { key: "fcyAmount", label: "FCY Amount", align: "right" },
          { key: "drFcy", label: "Dr FCY Amount", align: "right" },
          { key: "crFcy", label: "Cr FCY Amount", align: "right" },
          { key: "drAmount", label: "Dr Amount", align: "right" },
          { key: "crAmount", label: "Cr Amount", align: "right" },
          { key: "narration", label: "Narration" },
          { key: "jobNo", label: "Job No" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "createdBy", label: "Created By" },
          { key: "department", label: "Department" },
          { key: "boeNo", label: "BOE No" },
        ]}
        rows={entries.map((e): SearchableRow => {
          const v = e.voucher;
          const b = v.booking;
          const amount = Number(e.debit) > 0 ? e.debit : e.credit;
          const fcyAmount = e.fcyDebit && Number(e.fcyDebit) > 0 ? e.fcyDebit : e.fcyCredit;
          return {
            key: e.id,
            search: [v.voucherNo, v.branch.name, e.account.name, b?.jobNo, b?.shipmentNo].filter(Boolean).join(" "),
            cells: {
              branch: v.branch.name,
              voucherNo: (
                <Link href={`/accounts/vouchers/sales-invoice/${v.id}`} className="text-accent hover:underline">
                  {v.voucherNo}
                </Link>
              ),
              voucherDate: <span className="text-text-dim">{v.voucherDate.toLocaleDateString()}</span>,
              glDate: <span className="text-text-dim">{v.glDate ? v.glDate.toLocaleDateString() : "—"}</span>,
              status: <span className="text-text-dim">{v.status}</span>,
              book: <span className="text-text-dim">{v.book ?? "—"}</span>,
              account: e.account.name,
              currency: <span className="text-text-dim">{v.currency.code}</span>,
              exRate: <span className="text-text-dim">{v.exRate ? Number(v.exRate).toFixed(4) : "—"}</span>,
              amount: <span className="text-text-dim">{money(amount)}</span>,
              fcyAmount: <span className="text-text-dim">{money(fcyAmount)}</span>,
              drFcy: <span className="text-text-dim">{money(e.fcyDebit)}</span>,
              crFcy: <span className="text-text-dim">{money(e.fcyCredit)}</span>,
              drAmount: <span className="text-text-dim">{money(e.debit)}</span>,
              crAmount: <span className="text-text-dim">{money(e.credit)}</span>,
              narration: <span className="text-text-dim">{e.remarks ?? "—"}</span>,
              jobNo: <span className="text-text-dim">{b?.jobNo ?? "—"}</span>,
              shipmentNo: <span className="text-text-dim">{b?.shipmentNo ?? "—"}</span>,
              createdBy: <span className="text-text-dim">{v.createdBy?.displayName ?? "—"}</span>,
              department: <span className="text-text-dim">{b?.department.replaceAll("_", " ") ?? "—"}</span>,
              boeNo: <span className="text-text-dim">{b?.boeNo ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No posted sales invoices in this range — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
