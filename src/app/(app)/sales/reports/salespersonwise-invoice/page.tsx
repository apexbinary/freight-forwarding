import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { quickChangeVoucherStatus } from "@/app/(app)/accounts/actions";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma } from "@/generated/prisma/client";

// 04 Reports-Sales "Salespersonwise Invoice" - the tile description
// frames this as an approval workflow ("review assigned invoices and
// take action by verifying or rejecting them"), so Change Status maps
// onto the existing CREATED -> APPROVED/CANCELLED transition rather
// than a new status vocabulary.
export default async function SalespersonwiseInvoicePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const salesPersonId = param(sp, "salesPersonId");
  const orgId = param(sp, "orgId");

  const [users, orgs] = await Promise.all([
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.VoucherWhereInput = {
    companyId: session.companyId,
    jtmCode: "SALES_INVOICE",
    voucherDate: { gte: from, lte: to },
    ...(orgId ? { orgId } : {}),
    ...(salesPersonId ? { booking: { salesPersonId } } : {}),
  };

  const vouchers = await prisma.voucher.findMany({
    where,
    include: { org: true, currency: true, booking: { include: { salesPerson: true } } },
    orderBy: { voucherDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "orgId", label: "Organization", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Salespersonwise Invoice</h1>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), salesPersonId, orgId }}
      />

      <SearchableTable
        columns={[
          { key: "view", label: "View" },
          { key: "invoiceNo", label: "Invoice No" },
          { key: "invoiceDate", label: "Invoice Date" },
          { key: "customer", label: "Customer" },
          { key: "jobNo", label: "Job No." },
          { key: "shipmentNo", label: "Shipment No." },
          { key: "status", label: "Status" },
          { key: "changeStatus", label: "Change Status" },
          { key: "acName", label: "A/C Name" },
          { key: "currency", label: "Currency" },
          { key: "fcyAmount", label: "FCY Amount", align: "right" },
          { key: "salesperson", label: "Salesperson" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={vouchers.map((v): SearchableRow => {
          const b = v.booking;
          const bound = quickChangeVoucherStatus.bind(null, v.id);
          return {
            key: v.id,
            search: [v.voucherNo, v.org.name, b?.jobNo, b?.shipmentNo].filter(Boolean).join(" "),
            cells: {
              view: (
                <Link href={`/accounts/vouchers/sales-invoice/${v.id}`} className="text-accent hover:underline">
                  View
                </Link>
              ),
              invoiceNo: v.voucherNo,
              invoiceDate: <span className="text-text-dim">{v.voucherDate.toLocaleDateString()}</span>,
              customer: <span className="text-text-dim">{v.org.name}</span>,
              jobNo: <span className="text-text-dim">{b?.jobNo ?? "—"}</span>,
              shipmentNo: <span className="text-text-dim">{b?.shipmentNo ?? "—"}</span>,
              status: <span className="text-text-dim">{v.status}</span>,
              changeStatus:
                v.status === "CREATED" ? (
                  <div className="flex gap-2">
                    <form action={bound}>
                      <input type="hidden" name="status" value="APPROVED" />
                      <button type="submit" className="text-accent hover:underline">
                        Verify
                      </button>
                    </form>
                    <form action={bound}>
                      <input type="hidden" name="status" value="CANCELLED" />
                      <button type="submit" className="text-danger hover:underline">
                        Reject
                      </button>
                    </form>
                  </div>
                ) : (
                  <span className="text-text-faint">—</span>
                ),
              acName: <span className="text-text-dim">{v.org.name}</span>,
              currency: <span className="text-text-dim">{v.currency.code}</span>,
              fcyAmount: <span className="text-text-dim">{v.fcyAmount ? Number(v.fcyAmount).toFixed(2) : v.amount.toString()}</span>,
              salesperson: <span className="text-text-dim">{b?.salesPerson?.displayName ?? "—"}</span>,
              remarks: <span className="text-text-dim">{v.remarks ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No invoices match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
