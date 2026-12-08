import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

// 04-reference-field-inventory.md R-D8 "Job Check List" (page 852).
// Carrier Agent reuses the BookingParty CARRIER party type (distinct from
// Origin Agent=AGENT and Delivery Agent=carrierAgentOrg). POL ATD isn't
// modeled (this clone only has a single `ata`, no `atd`) — always "—".
export default async function JobCheckListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");
  const clientOrgId = param(sp, "clientOrgId");
  const salesPersonId = param(sp, "salesPersonId");
  const status = param(sp, "status");
  const jobNo = param(sp, "jobNo");

  const [clients, users] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
  ]);

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobDate: { gte: from, lte: to },
    ...(department ? { department: department as Department } : {}),
    ...(clientOrgId ? { clientOrgId } : {}),
    ...(salesPersonId ? { salesPersonId } : {}),
    ...(status ? { jobStatus: { contains: status, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      clientOrg: true, pol: true, pod: true, por: true, pof: true, carrierAgentOrg: true, salesPerson: true,
      containers: true,
      parties: { include: { org: true } },
    },
    orderBy: { jobDate: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    {
      type: "select",
      name: "department",
      label: "Department",
      options: ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"].map((d) => ({ value: d, label: d.replaceAll("_", " ") })),
    },
    { type: "select", name: "clientOrgId", label: "Client", options: clients.map((c) => ({ value: c.id, label: c.name })) },
    { type: "select", name: "salesPersonId", label: "Sales Person", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "text", name: "status", label: "Status" },
    { type: "text", name: "jobNo", label: "Job No" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Job Check List</h1>
      <p className="mb-4 text-sm text-text-dim">Per-job checklist of parties, routing, and dates.</p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), department, clientOrgId, salesPersonId, status, jobNo }} />

      <SearchableTable
        columns={[
          { key: "jobNo", label: "Job No" },
          { key: "jobStatus", label: "Job Status" },
          { key: "blNo", label: "BL / HAWB No" },
          { key: "mblNo", label: "MBL / MAWB No" },
          { key: "client", label: "Client Name" },
          { key: "shipper", label: "Shipper" },
          { key: "originAgent", label: "Origin Agent" },
          { key: "deliveryAgent", label: "Delivery Agent" },
          { key: "carrierAgent", label: "Carrier Agent" },
          { key: "consignee", label: "Consignee" },
          { key: "notify1", label: "Notify1" },
          { key: "notify2", label: "Notify2" },
          { key: "porName", label: "POR Name" },
          { key: "polName", label: "POL Name" },
          { key: "polEtd", label: "POL ETD" },
          { key: "podName", label: "POD Name" },
          { key: "podEta", label: "POD ETA" },
          { key: "pofName", label: "POF Name" },
          { key: "polAtd", label: "POL ATD" },
          { key: "polAta", label: "POL ATA" },
          { key: "pcs", label: "Pcs" },
          { key: "volume", label: "Volume" },
          { key: "gweight", label: "Gweight" },
          { key: "salesPerson", label: "Salesperson" },
        ]}
        rows={bookings.map((b): SearchableRow => {
          const pcs = b.containers.reduce((s, c) => s + (c.pcs ?? 0), 0);
          const weight = b.containers.reduce((s, c) => s + Number(c.grossWeight ?? 0), 0);
          const volume = b.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
          const shipper = b.parties.find((p) => p.type === "SHIPPER")?.org.name;
          const consignee = b.parties.find((p) => p.type === "CONSIGNEE")?.org.name;
          const originAgent = b.parties.find((p) => p.type === "AGENT")?.org.name;
          const carrierAgent = b.parties.find((p) => p.type === "CARRIER")?.org.name;
          const notify1 = b.parties.find((p) => p.type === "NOTIFY1")?.org.name;
          const notify2 = b.parties.find((p) => p.type === "NOTIFY2")?.org.name;
          return {
            key: b.id,
            search: [b.jobNo, b.clientOrg.name, b.hblNo, b.mblNo].filter(Boolean).join(" "),
            cells: {
              jobNo: (
                <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">{b.jobNo ?? "—"}</Link>
              ),
              jobStatus: <span className="text-text-dim">{b.jobStatus ?? "—"}</span>,
              blNo: <span className="text-text-dim">{b.hblNo ?? "—"}</span>,
              mblNo: <span className="text-text-dim">{b.mblNo ?? "—"}</span>,
              client: b.clientOrg.name,
              shipper: <span className="text-text-dim">{shipper ?? "—"}</span>,
              originAgent: <span className="text-text-dim">{originAgent ?? "—"}</span>,
              deliveryAgent: <span className="text-text-dim">{b.carrierAgentOrg?.name ?? "—"}</span>,
              carrierAgent: <span className="text-text-dim">{carrierAgent ?? "—"}</span>,
              consignee: <span className="text-text-dim">{consignee ?? "—"}</span>,
              notify1: <span className="text-text-dim">{notify1 ?? "—"}</span>,
              notify2: <span className="text-text-dim">{notify2 ?? "—"}</span>,
              porName: <span className="text-text-dim">{b.por?.name ?? "—"}</span>,
              polName: <span className="text-text-dim">{b.pol?.name ?? "—"}</span>,
              polEtd: <span className="text-text-dim">{b.etd ? b.etd.toLocaleDateString() : "—"}</span>,
              podName: <span className="text-text-dim">{b.pod?.name ?? "—"}</span>,
              podEta: <span className="text-text-dim">{b.eta ? b.eta.toLocaleDateString() : "—"}</span>,
              pofName: <span className="text-text-dim">{b.pof?.name ?? "—"}</span>,
              polAtd: <span className="text-text-dim">—</span>,
              polAta: <span className="text-text-dim">{b.ata ? b.ata.toLocaleDateString() : "—"}</span>,
              pcs: <span className="text-text-dim">{pcs || "—"}</span>,
              volume: <span className="text-text-dim">{volume ? volume.toFixed(3) : "—"}</span>,
              gweight: <span className="text-text-dim">{weight ? weight.toFixed(2) : "—"}</span>,
              salesPerson: <span className="text-text-dim">{b.salesPerson?.displayName ?? "—"}</span>,
            },
          };
        })}
        emptyMessage="No jobs match this filter — try widening the date range."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
