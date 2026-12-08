import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md D2 "BOE Dashboard" — no date range on the
// reference screen's own search panel (From/To dates are there, but the
// grid is keyed on job/BOE, not a single day), same showDateRange={false}
// family as Payables/Pending-Cargo elsewhere. Client O/S ageing buckets
// reuse the same open-invoice-minus-allocations logic as
// /accounts/receivables, bucketed by invoice age rather than per-invoice.
// Pending Claims sub-view: not built (reference buttons weren't confirmed).
export default async function BoeDashboardPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const branchId = param(sp, "branchId");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const department = param(sp, "department");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const jobNo = param(sp, "jobNo");
  const createdById = param(sp, "createdById");
  const jobStatus = param(sp, "jobStatus");
  const boeType = param(sp, "boeType");

  const [branches, clients, users, locations] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    ...(branchId ? { branchId } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(createdById ? { createdById } : {}),
    ...(jobStatus ? { jobStatus: { contains: jobStatus, mode: "insensitive" } } : {}),
    ...(boeType ? { boeType: { contains: boeType, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true,
      branch: true,
      salesPerson: true,
      pol: true,
      pod: true,
      vessel: true,
      voyage: true,
      createdBy: true,
      carrierAgentOrg: true,
      containers: true,
      charges: true,
      parties: { include: { org: true } },
    },
    orderBy: { jobDate: "desc" },
    take: 200,
  });

  const clientIds = [...new Set(bookings.map((b) => b.clientOrgId))];
  const invoices = await prisma.voucher.findMany({
    where: { companyId: session.companyId, jtmCode: "SALES_INVOICE", status: { not: "CANCELLED" }, orgId: { in: clientIds } },
    include: { allocationsReceived: true },
  });

  const now = Date.now();
  const osByClient = new Map<string, { total: number; over30: number; over60: number }>();
  for (const inv of invoices) {
    const allocated = inv.allocationsReceived.reduce((s, a) => s + Number(a.amount), 0);
    const outstanding = Number(inv.amount) - allocated;
    if (outstanding <= 0.001) continue;
    const ageDays = (now - inv.voucherDate.getTime()) / (1000 * 60 * 60 * 24);
    const bucket = osByClient.get(inv.orgId) ?? { total: 0, over30: 0, over60: 0 };
    bucket.total += outstanding;
    if (ageDays > 30) bucket.over30 += outstanding;
    if (ageDays > 60) bucket.over60 += outstanding;
    osByClient.set(inv.orgId, bucket);
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
    { type: "select", name: "polId", label: "Origin", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "select", name: "podId", label: "Destination", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "text", name: "jobStatus", label: "Job Status" },
    { type: "text", name: "boeType", label: "BOE Type" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">BOE Dashboard</h1>
      <p className="mb-4 text-sm text-text-dim">
        BOE details with claim date and open jobs, plus customer outstanding ageing. Pending Claims sub-view not
        built — see the plan's residual-scope note.
      </p>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ branchId, clientOrgId, salesPersonId, department, polId, podId, jobNo, createdById, jobStatus, boeType }}
      />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "client", label: "Client" },
          { key: "department", label: "Department" },
          { key: "salesPerson", label: "Salesperson" },
          { key: "pol", label: "POL" },
          { key: "pod", label: "POD" },
          { key: "jobDate", label: "Job Date" },
          { key: "hblNo", label: "HBL/HAWB No" },
          { key: "pcs", label: "No of Pcs" },
          { key: "weight", label: "Chargeable Weight" },
          { key: "vessel", label: "Vessel/Flight" },
          { key: "voyage", label: "Voyage/Flight No" },
          { key: "vehicleNo", label: "Vehicle Number" },
          { key: "shipper", label: "Shipper" },
          { key: "consignee", label: "Consignee" },
          { key: "deliveryAgent", label: "Delivery Agent" },
          { key: "kpiStatus", label: "KPI Status" },
          { key: "kpiUpdated", label: "KPI Last Update" },
          { key: "gp", label: "GP Amount", align: "right" },
          { key: "clientOsTotal", label: "Client O/S", align: "right" },
          { key: "clientOs30", label: "Client O/s >30d", align: "right" },
          { key: "clientOs60", label: "Client O/s >60d", align: "right" },
          { key: "operationsRemarks", label: "Operations Remarks" },
          { key: "branch", label: "Branch" },
          { key: "createdBy", label: "Created User" },
          { key: "boeNo", label: "BOE No." },
          { key: "declarationNo", label: "Declaration Number" },
          { key: "boeType", label: "BOE Type" },
          { key: "jobStatus", label: "Job Status" },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
          const weight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
          const sale = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.saleRate), 0);
          const cost = b.charges.reduce((s, c) => s + Number(c.qty) * Number(c.costRate), 0);
          const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
          const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
          const os = osByClient.get(b.clientOrgId);
          return {
            key: b.id,
            search: [b.jobNo, b.clientOrg.name, b.hblNo, b.boeNo, b.declarationNo].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                  {b.jobNo}
                </Link>
              ),
              client: b.clientOrg.name,
              department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
              salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
              pol: <span className="text-text-dim">{b.pol?.code ?? "—"}</span>,
              pod: <span className="text-text-dim">{b.pod?.code ?? "—"}</span>,
              jobDate: <span className="text-text-dim">{b.jobDate ? b.jobDate.toLocaleDateString() : "—"}</span>,
              hblNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              pcs: <span className="text-text-dim">{pcs || "—"}</span>,
              weight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
              vessel: <span className="text-text-dim">{b.vessel?.name ?? b.flightName ?? "—"}</span>,
              voyage: <span className="text-text-dim">{b.voyage?.voyageNo ?? b.flightNo ?? "—"}</span>,
              vehicleNo: <span className="text-text-dim">{b.vehicleNumber ?? "—"}</span>,
              shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
              consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
              deliveryAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
              kpiStatus: <span className="text-text-dim">{b.latestKpiStatus ?? "—"}</span>,
              kpiUpdated: <span className="text-text-dim">{b.latestKpiUpdateDate ? b.latestKpiUpdateDate.toLocaleDateString() : "—"}</span>,
              gp: <span className="text-text-dim">{(sale - cost).toFixed(2)}</span>,
              clientOsTotal: <span className="text-text-dim">{os ? os.total.toFixed(2) : "—"}</span>,
              clientOs30: <span className="text-text-dim">{os ? os.over30.toFixed(2) : "—"}</span>,
              clientOs60: <span className="text-text-dim">{os ? os.over60.toFixed(2) : "—"}</span>,
              operationsRemarks: <span className="text-text-dim">{b.operationsRemarks ?? "—"}</span>,
              branch: <span className="text-text-dim">{b.branch.name}</span>,
              createdBy: <span className="text-text-dim">{b.createdBy?.displayName ?? "—"}</span>,
              boeNo: <span className="text-text-dim">{b.boeNo ?? "—"}</span>,
              declarationNo: <span className="text-text-dim">{b.declarationNo ?? "—"}</span>,
              boeType: <span className="text-text-dim">{b.boeType ?? "—"}</span>,
              jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No jobs match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
