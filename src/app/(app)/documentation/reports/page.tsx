import { ModuleCards } from "@/components/ModuleCards";

// 04-reference-field-inventory.md "Reports - Docs" (22 tiles, R-D1-R-D22).
// Follows the same ModuleCards + sibling-route pattern as Reports-Sales.
export default function DocumentationReportsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Reports - Docs</h1>
      <ModuleCards
        items={[
          {
            href: "/documentation/reports/airlinewise-shipment-count",
            title: "Airlinewise Shipment Count",
            description: "Shipment count and gross weight per airline.",
            icon: "bar-chart",
          },
          {
            href: "/documentation/reports/consol-summary",
            title: "Consol Summary Report",
            description: "Containers, BLs, and volume grouped by department.",
            icon: "clipboard",
          },
          {
            href: "/documentation/reports/consol-summary-export",
            title: "Consol Summary Report (Export)",
            description: "Export-side sibling of Consol Summary Report.",
            icon: "clipboard",
          },
          {
            href: "/documentation/reports/container-activity",
            title: "Container Activity List",
            description: "Container-level activity/location detail per job.",
            icon: "container",
          },
          {
            href: "/documentation/reports/container-inventory-origin-agent",
            title: "Container Inventory Based On Origin Agent",
            description: "Import container inventory by overseas agent.",
            icon: "container",
          },
          {
            href: "/documentation/reports/eta-followup",
            title: "ETA Followup",
            description: "Jobs with upcoming/overdue ETAs.",
            icon: "radar",
          },
          {
            href: "/documentation/reports/etd-followup",
            title: "ETD Followup",
            description: "Jobs with upcoming/overdue ETDs.",
            icon: "radar",
          },
          {
            href: "/documentation/reports/job-check-list",
            title: "Job Check List",
            description: "Per-job checklist of parties, routing, and dates.",
            icon: "clipboard",
          },
          {
            href: "/documentation/reports/job-dsr",
            title: "Job DSR Report",
            description: "Supplier-level cargo tracker (heavily simplified — see in-page note).",
            icon: "clipboard",
          },
          {
            href: "/documentation/reports/load-list-vessel",
            title: "Load List for Vessel",
            description: "Jobs loaded onto a vessel.",
            icon: "ship",
          },
          {
            href: "/documentation/reports/kpi-status-update",
            title: "KPI - Shipment/Job Status Update",
            description: "Import customs milestone tracker.",
            icon: "clipboard",
          },
          {
            href: "/documentation/reports/loss-profit-job-list",
            title: "Loss Profit Job List",
            description: "Jobs where cost is booked but sale is not.",
            icon: "money",
          },
          {
            href: "/documentation/reports/nomination-salesperson-details",
            title: "Nomination / Salesperson Report Details",
            description: "Per-shipment nomination and salesperson detail.",
            icon: "bar-chart",
          },
          {
            href: "/documentation/reports/nomination-salesperson-summary",
            title: "Nomination / Salesperson Report Summary",
            description: "Rolled up by department and salesperson.",
            icon: "bar-chart",
          },
          {
            href: "/documentation/reports/pending-do",
            title: "Pending DO Report",
            description: "Import jobs with delivery order still pending.",
            icon: "clipboard",
          },
          {
            href: "/documentation/reports/sailing-followup",
            title: "Sailing Followup",
            description: "ETD/ETA and routing per job.",
            icon: "ship",
          },
          {
            href: "/documentation/reports/shipment-job-kpi-activity",
            title: "Shipment/Job KPI Activity List",
            description: "Per-job process-milestone activity log.",
            icon: "clipboard",
          },
          {
            href: "/documentation/reports/tonnage-air",
            title: "Tonnage Report Air",
            description: "Air shipment tonnage, weight, and GP.",
            icon: "bar-chart",
          },
          {
            href: "/documentation/reports/tonnage-sea",
            title: "Tonnage Report Sea",
            description: "Sea shipment tonnage, weight, and GP.",
            icon: "bar-chart",
          },
          {
            href: "/documentation/reports/despatch",
            title: "Despatch Report",
            description: "Original B/L despatch tracking per job.",
            icon: "file-signature",
          },
          {
            href: "/documentation/reports/container-transaction-storage",
            title: "Container Transaction and Storage",
            description: "Container-level transaction and storage detail.",
            icon: "container",
          },
          {
            href: "/documentation/jobs",
            title: "Work In Progress",
            description: "Jobs from opened to closed (same screen as All Jobs).",
            icon: "ship",
          },
        ]}
      />
    </div>
  );
}
