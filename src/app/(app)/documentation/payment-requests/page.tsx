import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { PaymentRequestModal } from "@/components/documentation/PaymentRequestModal";
import { createPaymentRequest, generatePaymentRequestVoucher } from "../actions";
import type { PaymentRequestStatus, Prisma } from "@/generated/prisma/client";

const STATUS_OPTIONS: { value: PaymentRequestStatus; label: string }[] = [
  { value: "WAITING_APPROVAL", label: "Waiting for Approval" },
  { value: "VOUCHER_GENERATED", label: "Payment Voucher Generated" },
  { value: "VOUCHER_NOT_GENERATED", label: "Payment Voucher Not Generated" },
];

// 04-reference-field-inventory.md D14 "Payment Request Monitor" — a pure
// approval queue (requests raised elsewhere), so no date range (an old
// unapproved request must stay visible), same family as HR Leave Requests.
export default async function PaymentRequestsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const status = param(sp, "status");
  const orgId = param(sp, "orgId");
  const requestNo = param(sp, "requestNo");
  const createdById = param(sp, "createdById");
  const narration = param(sp, "narration");

  const [branches, orgs, users, currencies, bookings] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
    prisma.booking.findMany({ where: { companyId: session.companyId }, orderBy: { enquiryDate: "desc" } }),
  ]);

  const where: Prisma.PaymentRequestWhereInput = {
    companyId: session.companyId,
    ...(branchId ? { branchId } : {}),
    ...(status ? { status: status as PaymentRequestStatus } : {}),
    ...(orgId ? { orgId } : {}),
    ...(requestNo ? { requestNo: { contains: requestNo, mode: "insensitive" } } : {}),
    ...(createdById ? { createdById } : {}),
    ...(narration ? { narration: { contains: narration, mode: "insensitive" } } : {}),
  };

  const requests = await prisma.paymentRequest.findMany({
    where,
    include: { org: true, branch: true, currency: true, createdBy: true, booking: true, voucher: true },
    orderBy: { createdAt: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Created Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "status", label: "Status", options: STATUS_OPTIONS },
    { type: "select", name: "orgId", label: "Account", options: orgs.map((o) => ({ value: o.id, label: o.name })) },
    { type: "text", name: "requestNo", label: "Payment Request No" },
    { type: "select", name: "createdById", label: "Created By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "text", name: "narration", label: "Narration" },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Payment Request Monitor</h1>
        <PaymentRequestModal
          action={createPaymentRequest}
          orgs={orgs.map((o) => ({ value: o.id, label: o.name }))}
          currencies={currencies.map((c) => ({ value: c.id, label: c.code }))}
          bookings={bookings.map((b) => ({ value: b.id, label: b.jobNo ?? b.shipmentNo ?? b.enquiryNo }))}
        />
      </div>

      <FilterPanel showDateRange={false} fields={fields} values={{ branchId, status, orgId, requestNo, createdById, narration }} />

      <SearchableTable
        columns={[
          { key: "requestNo", label: "Payment Request No" },
          { key: "account", label: "Account" },
          { key: "branch", label: "Branch" },
          { key: "shipment", label: "Shipment No" },
          { key: "amount", label: "Amount", align: "right" },
          { key: "narration", label: "Narration" },
          { key: "createdBy", label: "Created By" },
          { key: "status", label: "Status" },
          { key: "action", label: "" },
        ]}
        rows={requests.map((r): SearchableRow => ({
          key: r.id,
          search: [r.requestNo, r.org.name, r.narration].filter(Boolean).join(" "),
          cells: {
            requestNo: <span className="text-text">{r.requestNo}</span>,
            account: r.org.name,
            branch: <span className="text-text-dim">{r.branch.name}</span>,
            shipment: <span className="text-text-dim">{r.booking?.shipmentNo ?? r.booking?.jobNo ?? "—"}</span>,
            amount: <span className="text-text-dim">{r.currency.code} {Number(r.amount).toFixed(2)}</span>,
            narration: <span className="text-text-dim">{r.narration ?? "—"}</span>,
            createdBy: <span className="text-text-dim">{r.createdBy?.displayName ?? "—"}</span>,
            status: <span className="text-text-dim">{STATUS_OPTIONS.find((s) => s.value === r.status)?.label ?? r.status}</span>,
            action:
              r.status === "WAITING_APPROVAL" ? (
                <form action={generatePaymentRequestVoucher.bind(null, r.id)}>
                  <button type="submit" className="text-accent hover:underline">
                    Generate Voucher
                  </button>
                </form>
              ) : r.voucherId ? (
                <span className="text-text-dim">Voucher generated</span>
              ) : null,
          },
        }))}
        emptyMessage="No payment requests yet."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
