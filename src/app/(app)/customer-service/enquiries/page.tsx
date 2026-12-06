import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, EnquiryStatus, Prisma } from "@/generated/prisma/client";

export default async function EnquiriesListPage({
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
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const status = param(sp, "status");
  const createdById = param(sp, "createdById");
  const docNo = param(sp, "docNo");

  const [branches, clients, locations, users] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    enquiryDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(status ? { enquiryStatus: status as EnquiryStatus } : {}),
    ...(createdById ? { createdById } : {}),
    ...(docNo
      ? {
          OR: [
            { enquiryNo: { contains: docNo, mode: "insensitive" } },
            { shipmentNo: { contains: docNo, mode: "insensitive" } },
            { jobNo: { contains: docNo, mode: "insensitive" } },
            { hblNo: { contains: docNo, mode: "insensitive" } },
            { mblNo: { contains: docNo, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true, pol: true, pod: true, createdBy: true },
    orderBy: { enquiryDate: "desc" },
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
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    {
      type: "select",
      name: "status",
      label: "Status",
      options: ["PENDING", "APPROVED", "BUDGETARY", "CONFIRMED", "FLOATED"].map((s) => ({ value: s, label: s })),
    },
    { type: "text", name: "docNo", label: "Doc No", placeholder: "Enq/Shp/Job/HBL/MBL" },
    { type: "select", name: "createdById", label: "Created By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  const rows: SearchableRow[] = bookings.map((b) => ({
    key: b.id,
    search: [b.enquiryNo, b.clientOrg.name, b.department, b.enquiryStatus, b.shipmentNo, b.jobNo]
      .filter(Boolean)
      .join(" "),
    cells: {
      enquiryNo: (
        <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
          {b.enquiryNo}
        </Link>
      ),
      client: b.clientOrg.name,
      branch: <span className="text-text-dim">{b.branch.name}</span>,
      department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
      status: <span className="text-text-dim">{b.enquiryStatus}</span>,
      shipmentNo: <span className="text-text-dim">{b.shipmentNo ?? "—"}</span>,
      jobNo: <span className="text-text-dim">{b.jobNo ?? "—"}</span>,
      createdBy: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
    },
  }));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Enquiry Sheet</h1>
        <Link
          href="/customer-service/enquiries/new"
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
          clientOrgId,
          department,
          polId,
          podId,
          status,
          docNo,
          createdById,
        }}
      />

      <SearchableTable
        columns={[
          { key: "enquiryNo", label: "Enquiry No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "department", label: "Department" },
          { key: "status", label: "Status" },
          { key: "shipmentNo", label: "Shipment No" },
          { key: "jobNo", label: "Job No" },
          { key: "createdBy", label: "Created By" },
        ]}
        rows={rows}
        emptyMessage="No enquiries match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
