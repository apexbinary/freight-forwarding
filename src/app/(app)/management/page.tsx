import { ModuleCards } from "@/components/ModuleCards";

export default function ManagementHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Management</h1>
      <ModuleCards
        items={[
          {
            href: "/management/dashboard",
            title: "Management Dashboard",
            description: "Funnel, GP by month, top customers, and TEU volume",
            icon: "bar-chart",
          },
          {
            // Same reference screen as Documentation's "All Jobs" tile
            // (03-reference-menu-walkthrough.md) — reused rather than
            // duplicated.
            href: "/documentation/jobs",
            title: "All Jobs-MIS",
            description: "List of all jobs with the full operational-status and date-range filter set.",
            icon: "file-text",
          },
          {
            href: "/management/reports",
            title: "Reports - MIS",
            description: "All Shipment Summary, profitability, KPI, and salesperson reports.",
            icon: "clipboard",
          },
          {
            href: "/management/dashboard-reports",
            title: "Management Dashboard - Reports",
            description: "Open Job Status, Pending Claims, GP Statistics, and A/R & A/P ageing.",
            icon: "clipboard",
          },
          {
            href: "/management/user-access",
            title: "User Access",
            description: "Users with their status, type, and rights.",
            icon: "users",
          },
          {
            href: "/management/user-performance",
            title: "User wise performance",
            description: "Per-user Enquiry/Quote/Shipment/Job/Voucher/Call Sheet activity counts.",
            icon: "bar-chart",
          },
          {
            href: "/management/data-backup-export",
            title: "Data Backup Export",
            description: "21 export categories across Master Data/Reports/Transactions.",
            icon: "database",
          },
        ]}
      />
    </div>
  );
}
