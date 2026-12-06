import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, QuotationStatus, Prisma } from "@/generated/prisma/client";

export default async function QuotationsListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const department = param(sp, "department");
  const status = param(sp, "status");
  const docNo = param(sp, "docNo");

  const [branches, clients] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const bookingFilter: Prisma.BookingWhereInput = {
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(department ? { department: department as Department } : {}),
  };

  const and: Prisma.QuotationWhereInput[] = [
    { companyId: session.companyId },
    { quoteDate: { gte: from, lte: to } },
  ];
  if (status) and.push({ status: status as QuotationStatus });
  if (Object.keys(bookingFilter).length > 0) and.push({ booking: bookingFilter });
  if (docNo) {
    and.push({
      OR: [
        { quoteNo: { contains: docNo, mode: "insensitive" } },
        { booking: { enquiryNo: { contains: docNo, mode: "insensitive" } } },
      ],
    });
  }

  const quotations = await prisma.quotation.findMany({
    where: { AND: and },
    include: { booking: { include: { clientOrg: true, branch: true } } },
    orderBy: { quoteDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: [
        "AIR_EXPORT",
        "AIR_IMPORT",
        "LCL_EXPORT",
        "LCL_IMPORT",
        "SEA_EXPORT_FCL",
        "SEA_IMPORT_FCL",
        "TRANSPORTATION",
      ].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    { type: "select", name: "status", label: "Status", options: ["CREATED", "CONFIRMED"].map((s) => ({ value: s, label: s })) },
    { type: "text", name: "docNo", label: "Doc No", placeholder: "Quote No / Enquiry No" },
  ];

  const rows: SearchableRow[] = quotations.map((q) => ({
    key: q.id,
    search: [q.quoteNo, q.booking.clientOrg.name, q.booking.enquiryNo, q.status].filter(Boolean).join(" "),
    cells: {
      quoteNo: (
        <Link href={`/quotations/list/${q.id}`} className="text-accent hover:underline">
          {q.quoteNo}
        </Link>
      ),
      client: q.booking.clientOrg.name,
      branch: <span className="text-text-dim">{q.booking.branch.name}</span>,
      enquiryNo: <span className="text-text-dim">{q.booking.enquiryNo}</span>,
      status: <span className="text-text-dim">{q.status}</span>,
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Quotations</h1>

      <FilterPanel
        fields={fields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          branchId,
          clientOrgId,
          department,
          status,
          docNo,
        }}
      />

      <SearchableTable
        columns={[
          { key: "quoteNo", label: "Quote No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "enquiryNo", label: "Enquiry No" },
          { key: "status", label: "Status" },
        ]}
        rows={rows}
        emptyMessage="No quotations match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
