import { Fragment } from "react";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const DEPARTMENT_OPTIONS = [
  { value: "LCL_EXPORT", label: "LCL EXPORT" },
  { value: "SEA_EXPORT_FCL", label: "SEA EXPORT FULL CONTAINER LOAD" },
];

// 04 O2's own 14-value status vocabulary (Booked/Received/Loaded/...),
// distinct from the 49-value OperationalStatus enum used elsewhere —
// this is a shipment-movement stage, stored as free text on
// Booking.shipmentStatus, not the job-lifecycle OperationalStatus.
const STATUS_OPTIONS = [
  "Booked",
  "Received",
  "Loaded",
  "Sailed",
  "Departed",
  "Arrived",
  "Unloaded",
  "Delivered",
  "Cancelled",
  "Closed",
  "Opened",
  "Picked Up",
  "ROT Received",
  "Ready to Invoice",
].map((s) => ({ value: s, label: s }));

function sum(values: ({ toString(): string } | number | null | undefined)[]) {
  return values.reduce((s: number, v) => s + (v ? Number(v) : 0), 0);
}

function fmt(n: number) {
  return n ? n.toLocaleString() : "—";
}

type ShipmentLike = Awaited<ReturnType<typeof loadJobs>>[number] | Awaited<ReturnType<typeof loadJobs>>[number]["childShipments"][number];

async function loadJobs(where: Prisma.BookingWhereInput) {
  return prisma.booking.findMany({
    where,
    include: {
      vessel: true,
      voyage: true,
      clientOrg: true,
      pol: true,
      pod: true,
      pof: true,
      containers: true,
      childShipments: {
        include: { clientOrg: true, pol: true, pod: true, pof: true, containers: true },
      },
    },
    orderBy: { etd: "desc" },
  });
}

function shipmentTotals(s: ShipmentLike) {
  return {
    pcs: sum(s.containers.map((c) => c.pcs)),
    weight: sum(s.containers.map((c) => c.grossWeight)),
    volume: sum(s.containers.map((c) => c.volume)),
  };
}

export default async function ContainerLoadListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const from = param(sp, "from");
  const to = param(sp, "to");
  const department = param(sp, "department");
  const status = param(sp, "status");
  const polId = param(sp, "polId");
  const podId = param(sp, "podId");
  const vesselName = param(sp, "vesselName");
  const voyageNo = param(sp, "voyageNo");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");
  const blNo = param(sp, "blNo");

  const locations = await prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    parentBookingId: null,
    ...(from || to
      ? {
          etd: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
          },
        }
      : {}),
    ...(department ? { department: department as Department } : {}),
    ...(status ? { shipmentStatus: status } : {}),
    ...(polId ? { polId } : {}),
    ...(podId ? { podId } : {}),
    ...(vesselName ? { vessel: { name: { contains: vesselName, mode: "insensitive" } } } : {}),
    ...(voyageNo ? { voyage: { voyageNo: { contains: voyageNo, mode: "insensitive" } } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(blNo ? { hblNo: { contains: blNo, mode: "insensitive" } } : {}),
  };

  const jobs = await loadJobs(where);

  const fields: FilterFieldDef[] = [
    { type: "text", name: "from", label: "From Date" },
    { type: "text", name: "to", label: "To Date" },
    { type: "select", name: "department", label: "Department", options: DEPARTMENT_OPTIONS },
    { type: "select", name: "status", label: "Status", options: STATUS_OPTIONS },
    { type: "select", name: "polId", label: "POL", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "vesselName", label: "Vessel Name" },
    { type: "text", name: "voyageNo", label: "Voyage No" },
    { type: "select", name: "podId", label: "POD", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
    { type: "text", name: "blNo", label: "BL No" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Container Load List</h1>
      <p className="mb-4 text-sm text-text-dim">
        Grouped by Job No, Vessel Name, Voyage No, ETD, and Cutoff Date — shipments listed below each job.
      </p>

      <FilterPanel
        showDateRange={false}
        fields={fields}
        values={{ from, to, department, status, polId, podId, vesselName, voyageNo, jobNo, shipmentNo, blNo }}
      />

      {jobs.length === 0 ? (
        <p className="px-3 py-6 text-center text-text-faint">No jobs match this filter — try widening the date range.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-1 text-text-dim">
              <tr>
                <th className="px-3 py-2 font-medium">Shipment No</th>
                <th className="px-3 py-2 font-medium">Shipment Date</th>
                <th className="px-3 py-2 font-medium">HBL No</th>
                <th className="px-3 py-2 font-medium">Client</th>
                <th className="px-3 py-2 font-medium">Freight Terms</th>
                <th className="px-3 py-2 font-medium">POL</th>
                <th className="px-3 py-2 font-medium">POD</th>
                <th className="px-3 py-2 font-medium">POF</th>
                <th className="px-3 py-2 text-right font-medium">No of Pcs</th>
                <th className="px-3 py-2 font-medium">Unit</th>
                <th className="px-3 py-2 text-right font-medium">G.Weight</th>
                <th className="px-3 py-2 text-right font-medium">Volume</th>
                <th className="px-3 py-2 font-medium">Is Transhipment?</th>
                <th className="px-3 py-2 font-medium">Transhipment ETA</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const shipments: ShipmentLike[] = job.childShipments.length > 0 ? job.childShipments : [job];
                const totals = shipments.reduce(
                  (acc, s) => {
                    const t = shipmentTotals(s);
                    return { pcs: acc.pcs + t.pcs, weight: acc.weight + t.weight, volume: acc.volume + t.volume };
                  },
                  { pcs: 0, weight: 0, volume: 0 }
                );

                return (
                  <Fragment key={job.id}>
                    <tr className="border-t border-border bg-bg-1">
                      <td colSpan={14} className="px-3 py-2 font-medium text-text">
                        Job No: {job.jobNo ?? "—"} · Vessel: {job.vessel?.name ?? "—"} · Voyage: {job.voyage?.voyageNo ?? "—"} · ETD:{" "}
                        {job.etd ? job.etd.toLocaleDateString() : "—"} · Cutoff: {job.portCutoffDate ? job.portCutoffDate.toLocaleDateString() : "—"}
                      </td>
                    </tr>
                    {shipments.map((s) => {
                      const t = shipmentTotals(s);
                      return (
                        <tr key={s.id} className="border-t border-border-soft hover:bg-bg-1">
                          <td className="px-3 py-2">
                            <Link href={`/bookings/${s.id}`} className="text-accent hover:underline">
                              {s.shipmentNo ?? s.jobNo ?? "—"}
                            </Link>
                          </td>
                          <td className="px-3 py-2 text-text-dim">{s.shipmentDate ? s.shipmentDate.toLocaleDateString() : "—"}</td>
                          <td className="px-3 py-2 text-text-dim">{s.hblNo ?? "—"}</td>
                          <td className="px-3 py-2 text-text-dim">{s.clientOrg.name}</td>
                          <td className="px-3 py-2 text-text-dim">{s.freightTerms ?? "—"}</td>
                          <td className="px-3 py-2 text-text-dim">{s.pol?.name ?? "—"}</td>
                          <td className="px-3 py-2 text-text-dim">{s.pod?.name ?? "—"}</td>
                          <td className="px-3 py-2 text-text-dim">{s.pof?.name ?? "—"}</td>
                          <td className="px-3 py-2 text-right text-text-dim">{fmt(t.pcs)}</td>
                          <td className="px-3 py-2 text-text-dim">{s.packageUnit ?? "—"}</td>
                          <td className="px-3 py-2 text-right text-text-dim">{fmt(t.weight)}</td>
                          <td className="px-3 py-2 text-right text-text-dim">{fmt(t.volume)}</td>
                          <td className="px-3 py-2 text-text-dim">{s.isTranshipment ? "Yes" : "No"}</td>
                          <td className="px-3 py-2 text-text-dim">{s.transhipmentEta ? s.transhipmentEta.toLocaleDateString() : "—"}</td>
                        </tr>
                      );
                    })}
                    <tr className="border-t border-border-soft bg-bg-1">
                      <td colSpan={8} className="px-3 py-2 text-right font-medium text-text">
                        Total
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-text">{fmt(totals.pcs)}</td>
                      <td className="px-3 py-2" />
                      <td className="px-3 py-2 text-right font-medium text-text">{fmt(totals.weight)}</td>
                      <td className="px-3 py-2 text-right font-medium text-text">{fmt(totals.volume)}</td>
                      <td className="px-3 py-2" colSpan={2} />
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
