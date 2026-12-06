import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, OperationalStatus, Prisma } from "@/generated/prisma/client";

export default async function AllJobsPage({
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
  const operationalStatus = param(sp, "operationalStatus");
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
    jobNo: { not: null },
    jobDate: { gte: from, lte: to },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(operationalStatus ? { operationalStatus: operationalStatus as OperationalStatus } : {}),
    ...(createdById ? { createdById } : {}),
    ...(docNo
      ? {
          OR: [
            { jobNo: { contains: docNo, mode: "insensitive" } },
            { shipmentNo: { contains: docNo, mode: "insensitive" } },
            { hblNo: { contains: docNo, mode: "insensitive" } },
            { mblNo: { contains: docNo, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true, pol: true, pod: true, createdBy: true },
    orderBy: { jobDate: "desc" },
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
      name: "operationalStatus",
      label: "Operational Status",
      options: [
        "OPENED",
        "VALIDATED",
        "ACTIVITY_COMPLETED",
        "CLOSED",
        "RE_OPENED",
        "EXIT",
        "CUSTOMS",
        "ON_RAIL",
        "DISCHARGED",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "PICK_UP",
        "VAT_INSPECTION",
        "MOFAIC",
      ].map((s) => ({ value: s, label: s.replaceAll("_", " ") })),
    },
    { type: "text", name: "docNo", label: "Doc No", placeholder: "Job/Shipment/HBL/MBL" },
    { type: "select", name: "createdById", label: "Created By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
  ];

  const rows: SearchableRow[] = jobs.map((j) => ({
    key: j.id,
    search: [j.jobNo, j.clientOrg.name, j.pol?.code, j.pod?.code, j.jobStatus, j.operationalStatus]
      .filter(Boolean)
      .join(" "),
    cells: {
      jobNo: (
        <Link href={`/bookings/${j.id}`} className="text-accent hover:underline">
          {j.jobNo}
        </Link>
      ),
      client: j.clientOrg.name,
      branch: <span className="text-text-dim">{j.branch.name}</span>,
      pol: <span className="text-text-dim">{j.pol?.code ?? "—"}</span>,
      pod: <span className="text-text-dim">{j.pod?.code ?? "—"}</span>,
      jobStatus: <span className="text-text-dim">{j.jobStatus ?? "—"}</span>,
      operationalStatus: <span className="text-text-dim">{j.operationalStatus?.replaceAll("_", " ") ?? "—"}</span>,
      createdBy: <span className="text-text-dim">{j.createdBy?.displayName ?? "—"}</span>,
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">All Jobs</h1>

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
          operationalStatus,
          docNo,
          createdById,
        }}
      />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "branch", label: "Branch" },
          { key: "pol", label: "POL" },
          { key: "pod", label: "POD" },
          { key: "jobStatus", label: "Job Status" },
          { key: "operationalStatus", label: "Operational Status" },
          { key: "createdBy", label: "Created By" },
        ]}
        rows={rows}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
