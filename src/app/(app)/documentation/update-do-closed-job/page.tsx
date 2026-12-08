import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { updateClosedJobDo } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

const DATE_FIELD_OPTIONS = [
  { value: "JOB_DATE", label: "Job Date" },
  { value: "JOB_CLOSE_DATE", label: "Job Close Date" },
];

// 04-reference-field-inventory.md D16 "Update DO - Closed Job" — closed
// export jobs only, with an inline per-row edit for DO No/DO Date/DO Status
// (new additive Booking fields, alongside the pre-existing doDate).
export default async function UpdateDoClosedJobPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateField = param(sp, "dateField") ?? "JOB_DATE";
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const hblNo = param(sp, "hblNo");
  const mblNo = param(sp, "mblNo");
  const jobNo = param(sp, "jobNo");
  const shipmentNo = param(sp, "shipmentNo");
  const branchId = param(sp, "branchId");

  const dateColumn = dateField === "JOB_CLOSE_DATE" ? "jobClosedDate" : "jobDate";

  const branches = await prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } });

  const where: Prisma.BookingWhereInput = {
    companyId: session.companyId,
    jobStatus: "Closed",
    department: { in: ["AIR_EXPORT", "LCL_EXPORT", "SEA_EXPORT_FCL"] },
    [dateColumn]: { gte: from, lte: to },
    ...(hblNo ? { hblNo: { contains: hblNo, mode: "insensitive" } } : {}),
    ...(mblNo ? { mblNo: { contains: mblNo, mode: "insensitive" } } : {}),
    ...(jobNo ? { jobNo: { contains: jobNo, mode: "insensitive" } } : {}),
    ...(shipmentNo ? { shipmentNo: { contains: shipmentNo, mode: "insensitive" } } : {}),
    ...(branchId ? { branchId } : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { clientOrg: true, branch: true },
    orderBy: { jobDate: "desc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "dateField", label: "Date Range", options: DATE_FIELD_OPTIONS },
    { type: "text", name: "hblNo", label: "HBL No" },
    { type: "text", name: "mblNo", label: "MBL No" },
    { type: "text", name: "jobNo", label: "Job No" },
    { type: "text", name: "shipmentNo", label: "Shipment No" },
    { type: "select", name: "branchId", label: "Branch", options: branches.map((b) => ({ value: b.id, label: b.name })) },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Update DO - Closed Job</h1>
      <p className="mb-4 text-sm text-text-dim">Update DO No., DO Date, and DO Status for closed export jobs.</p>

      <FilterPanel
        fields={fields}
        values={{ datePreset: preset, from: param(sp, "from"), to: param(sp, "to"), dateField, hblNo, mblNo, jobNo, shipmentNo, branchId }}
      />

      {bookings.length === 0 ? (
        <p className="px-3 py-6 text-center text-text-faint">No closed jobs match this filter.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-1 text-text-dim">
              <tr>
                <th className="px-3 py-2 font-medium">Job No</th>
                <th className="px-3 py-2 font-medium">Client</th>
                <th className="px-3 py-2 font-medium">Branch</th>
                <th className="px-3 py-2 font-medium">DO No</th>
                <th className="px-3 py-2 font-medium">DO Date</th>
                <th className="px-3 py-2 font-medium">DO Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-t border-border-soft hover:bg-bg-1">
                  <td className="px-3 py-2">
                    <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                      {b.jobNo}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-text-dim">{b.clientOrg.name}</td>
                  <td className="px-3 py-2 text-text-dim">{b.branch.name}</td>
                  <td colSpan={4} className="px-3 py-2">
                    <form action={updateClosedJobDo.bind(null, b.id)} className="flex flex-wrap gap-2">
                      <input name="doNo" defaultValue={b.doNo ?? ""} placeholder="DO No" className="w-32" />
                      <input name="doDate" type="date" defaultValue={b.doDate?.toISOString().slice(0, 10) ?? ""} className="w-40" />
                      <input name="doStatus" defaultValue={b.doStatus ?? ""} placeholder="DO Status" className="w-32" />
                      <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
