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
        ]}
      />
    </div>
  );
}
