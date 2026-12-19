import Link from "next/link";
import {
  FileText,
  Ship,
  Briefcase,
  FileSignature,
  Building2,
  Users,
  PlaneLanding,
  CalendarClock,
  type LucideIcon,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getOverviewDashboard } from "@/lib/dashboard";
import { SearchableTable } from "@/components/common/SearchableTable";

const TILE_BADGES = [
  "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
  "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  "bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400",
  "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  "bg-teal-100 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400",
  "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
  "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
];

function StatTile({ label, value, icon: Icon, badge, href }: { label: string; value: number; icon: LucideIcon; badge: string; href?: string }) {
  const body = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${badge}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <div className="text-2xl font-semibold leading-tight text-text">{value}</div>
        <div className="truncate text-sm text-text-dim">{label}</div>
      </div>
    </>
  );
  const className = "flex items-center gap-3 rounded-lg border border-border bg-bg-1 p-4 transition";
  return href ? (
    <Link href={href} className={`${className} hover:border-accent hover:bg-bg-2`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function DeptBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 3 : 0) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="w-44 shrink-0 truncate text-sm text-text-dim" title={label}>
        {label}
      </div>
      <div className="h-2.5 flex-1 rounded-full bg-bg-2">
        <div className="h-2.5 rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <div className="w-8 shrink-0 text-right text-sm font-medium text-text">{value}</div>
    </div>
  );
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;

  const data = await getOverviewDashboard(session.companyId);
  const maxDept = Math.max(1, ...data.departmentCounts.map((d) => d.count));
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  // Matches the date math in getOverviewDashboard() so each tile's link
  // reproduces that same count on the target list page. These report pages
  // all default their date filter to "today only" when from/to are omitted
  // (see dateRange.ts), so tiles whose underlying count has no date
  // restriction pass an early `from` to effectively show all-time instead.
  const now = new Date();
  const toISO = (d: Date) => d.toISOString().slice(0, 10);
  const monthStartISO = toISO(new Date(now.getFullYear(), now.getMonth(), 1));
  const allTimeFrom = "2000-01-01";
  const todayISO = toISO(now);
  const in14DaysISO = toISO(new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000));

  const tiles: { label: string; value: number; icon: LucideIcon; href?: string }[] = [
    {
      label: "Enquiries This Month",
      value: data.tiles.enquiriesThisMonth,
      icon: FileText,
      href: `/customer-service/enquiries?dateField=ENQUIRY_DATE&from=${monthStartISO}`,
    },
    {
      label: "Active Shipments",
      value: data.tiles.activeShipments,
      icon: Ship,
      href: `/customer-service/all-shipments?dateField=SHIPMENT_DATE&from=${allTimeFrom}&stage=ACTIVE`,
    },
    {
      label: "Open Jobs",
      value: data.tiles.openJobs,
      icon: Briefcase,
      href: `/documentation/jobs?dateField=JOB_DATE&from=${allTimeFrom}`,
    },
    {
      label: "Pending Quotations",
      value: data.tiles.pendingQuotations,
      icon: FileSignature,
      href: `/quotations/list?status=CREATED&datePreset=CUSTOM&from=${allTimeFrom}&to=${todayISO}`,
    },
    {
      label: "Active Clients",
      value: data.tiles.activeClients,
      icon: Building2,
      href: "/masters/organizations?category=CLIENT&status=ACTIVE",
    },
    {
      label: "Active Employees",
      value: data.tiles.activeEmployees,
      icon: Users,
      href: "/hr/employees?status=ACTIVE",
    },
    {
      label: "Arrivals (Next 14 Days)",
      value: data.tiles.upcomingArrivals,
      icon: PlaneLanding,
      href: `/customer-service/reports/pending-arrival?from=${todayISO}&to=${in14DaysISO}`,
    },
    {
      label: "Pending Leave Requests",
      value: data.tiles.pendingLeaveRequests,
      icon: CalendarClock,
      href: "/hr/leave-requests?status=PENDING",
    },
  ];

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-text">Dashboard</h1>
        <p className="text-sm text-text-dim">{today}</p>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t, i) => (
          <StatTile key={t.label} label={t.label} value={t.value} icon={t.icon} href={t.href} badge={TILE_BADGES[i % TILE_BADGES.length]} />
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-text">Bookings by Department (This Month)</h2>
          <div className="rounded-lg border border-border bg-bg-1 p-4">
            {data.departmentCounts.length === 0 ? (
              <p className="text-sm text-text-faint">No bookings this month yet.</p>
            ) : (
              <div className="space-y-3">
                {data.departmentCounts.map((d) => (
                  <DeptBar key={d.department} label={d.department.replaceAll("_", " ")} value={d.count} max={maxDept} />
                ))}
              </div>
            )}
          </div>

          <h2 className="mb-3 mt-8 text-sm font-semibold text-text">Upcoming Arrivals (ETA)</h2>
          <div className="rounded-lg border border-border bg-bg-1">
            {data.upcomingEtas.length === 0 ? (
              <p className="p-4 text-sm text-text-faint">No upcoming arrivals.</p>
            ) : (
              <ul>
                {data.upcomingEtas.map((b) => (
                  <li key={b.id} className="border-b border-border-soft px-4 py-2.5 text-sm last:border-b-0">
                    <Link href={`/bookings/${b.id}`} className="font-medium text-accent hover:underline">
                      {b.reference}
                    </Link>
                    <div className="mt-0.5 flex items-center justify-between text-xs text-text-dim">
                      <span>
                        {b.clientName}
                        {b.pol && b.pod ? ` · ${b.pol} → ${b.pod}` : ""}
                      </span>
                      <span className="text-text-faint">{b.eta.toLocaleDateString()}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="lg:col-span-3">
          <h2 className="mb-3 text-sm font-semibold text-text">Recent Bookings</h2>
          <SearchableTable
            columns={[
              { key: "enquiryNo", label: "Enquiry No." },
              { key: "client", label: "Client" },
              { key: "department", label: "Department" },
              { key: "status", label: "Status" },
              { key: "created", label: "Created" },
            ]}
            rows={data.recentBookings.map((b) => ({
              key: b.id,
              search: [b.enquiryNo, b.clientName, b.department, b.status].join(" "),
              cells: {
                enquiryNo: (
                  <Link href={`/bookings/${b.id}`} className="text-accent hover:underline">
                    {b.enquiryNo}
                  </Link>
                ),
                client: <span className="text-text-dim">{b.clientName}</span>,
                department: <span className="text-text-dim">{b.department.replaceAll("_", " ")}</span>,
                status: <span className="rounded-full bg-bg-2 px-2 py-0.5 text-xs text-text-dim">{b.status}</span>,
                created: <span className="text-text-dim">{b.date.toLocaleDateString()}</span>,
              },
            }))}
            emptyMessage="No bookings yet."
          />
        </section>
      </div>
    </div>
  );
}
