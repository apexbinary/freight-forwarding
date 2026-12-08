import { Fragment } from "react";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Department, Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "SHIPMENT_DATE", label: "Shipment Date" },
];

// 04-reference-field-inventory.md R-D2/R-D3 "Consol Summary Report" (pages
// 917/918 — regular and export-only siblings). Nominated/FH (Freight-
// Handled) local-vs-transhipment BL/volume splits are a genuinely new
// concept this clone's schema doesn't model at all (no nomination tracking
// anywhere) — those columns are kept (matching the confirmed 23-column
// spec) but always show "—" rather than being dropped or faked. Trans/
// Local BL counts instead reuse the existing childShipments/isTranshipment
// relation already built for Job consolidation.
export async function ConsolSummaryReport({
  searchParams,
  exportOnly,
  title,
}: {
  searchParams: Promise<RawSearchParams>;
  exportOnly: boolean;
  title: string;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const department = param(sp, "department");
  const jobNo = param(sp, "jobNo");

  const dateColumn = dateField === "SHIPMENT_DATE" ? "shipmentDate" : "jobDate";
  const exportDepts: Department[] = ["AIR_EXPORT", "LCL_EXPORT", "SEA_EXPORT_FCL"];

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobNo: { not: null },
    parentBookingId: null,
    [dateColumn]: { gte: from, lte: to },
    ...(exportOnly ? { department: { in: exportDepts } } : {}),
    ...(department ? { department: department as Department } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
  };

  const jobs = await prisma.booking.findMany({
    where,
    include: {
      pol: true,
      carrierAgentOrg: true,
      containers: { include: { containerType: true } },
      childShipments: true,
    },
    orderBy: { department: "asc" },
  });

  const byDept = new Map<string, typeof jobs>();
  for (const j of jobs) {
    const list = byDept.get(j.department) ?? [];
    list.push(j);
    byDept.set(j.department, list);
  }

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    {
      type: "select",
      name: "department",
      label: "Department",
      options: (exportOnly ? exportDepts : ["AIR_EXPORT", "AIR_IMPORT", "LCL_EXPORT", "LCL_IMPORT", "SEA_EXPORT_FCL", "SEA_IMPORT_FCL", "TRANSPORTATION"]).map((d) => ({
        value: d,
        label: d.replaceAll("_", " "),
      })),
    },
    { type: "text", name: "jobNo", label: "Job No" },
  ];

  const columns = [
    "Job No.", "POL Name", "No of Containers", "No of Teu", "Container Type", "Origin Agent", "ETA",
    "Total Volume", "Total BLs", "Trans BLs", "Local BLs", "Trans Volume", "Local Volume",
    "Nominated Local BLs", "Nominated Local Volume", "FH Local Volume", "FH Trans Volume",
    "Nominated Trans BLs", "Nominated Trans Volume", "FH Trans BLs", "FH Local BLs",
    "Prepaid Shipments", "Collect Shipments",
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">{title}</h1>
      <p className="mb-4 text-sm text-text-dim">
        Grouped by Department. Nominated/FH local-vs-transhipment splits aren&apos;t modeled in this clone (no
        nomination tracking exists) — those columns always show &quot;—&quot;.
      </p>

      <FilterPanel fields={fields} values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, department, jobNo }} />

      {jobs.length === 0 ? (
        <p className="px-3 py-6 text-center text-text-faint">No jobs match this filter.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-1 text-text-dim">
              <tr>
                {columns.map((c) => (
                  <th key={c} className="whitespace-nowrap px-3 py-2 font-medium">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...byDept.entries()].map(([dept, rows]) => (
                <Fragment key={dept}>
                  <tr className="border-t border-border bg-bg-1">
                    <td colSpan={columns.length} className="px-3 py-2 font-medium text-text">
                      {dept.replaceAll("_", " ")}
                    </td>
                  </tr>
                  {rows.map((j) => {
                    const totalBLs = j.childShipments.length || 1;
                    const transBLs = j.childShipments.filter((s) => s.isTranshipment).length;
                    const localBLs = totalBLs - transBLs;
                    const totalVolume = j.containers.reduce((s, c) => s + Number(c.volume ?? 0), 0);
                    const teu = j.containers.reduce((s, c) => s + Number(c.containerType?.teu ?? 0), 0);
                    const containerTypes = [...new Set(j.containers.map((c) => c.containerType?.isoCode).filter(Boolean))].join(", ");
                    return (
                      <tr key={j.id} className="border-t border-border-soft hover:bg-bg-1">
                        <td className="px-3 py-2">
                          <Link href={`/bookings/${j.id}`} className="text-accent hover:underline">{j.jobNo}</Link>
                        </td>
                        <td className="px-3 py-2 text-text-dim">{j.pol?.name ?? "—"}</td>
                        <td className="px-3 py-2 text-text-dim">{j.containers.length || "—"}</td>
                        <td className="px-3 py-2 text-text-dim">{teu ? teu.toFixed(2) : "—"}</td>
                        <td className="px-3 py-2 text-text-dim">{containerTypes || "—"}</td>
                        <td className="px-3 py-2 text-text-dim">{j.carrierAgentOrg?.name ?? "—"}</td>
                        <td className="px-3 py-2 text-text-dim">{j.eta ? j.eta.toLocaleDateString() : "—"}</td>
                        <td className="px-3 py-2 text-text-dim">{totalVolume ? totalVolume.toFixed(3) : "—"}</td>
                        <td className="px-3 py-2 text-text-dim">{totalBLs}</td>
                        <td className="px-3 py-2 text-text-dim">{transBLs}</td>
                        <td className="px-3 py-2 text-text-dim">{localBLs}</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                        <td className="px-3 py-2 text-text-dim">—</td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
