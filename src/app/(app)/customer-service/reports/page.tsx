import { ModuleCards } from "@/components/ModuleCards";

// 04-reference-field-inventory.md "Customer Service: Reports - CS" (16
// sub-reports, R1-R16). Same ModuleCards + sibling-route pattern as
// Reports-Docs/Reports-Sales/Reports-HR.
export default function CustomerServiceReportsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Reports - CS</h1>
      <ModuleCards
        items={[
          {
            href: "/customer-service/reports/agent-followup",
            title: "Agent Followup",
            description: "Shipments pending followup with the origin agent.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/buyer-consolidation",
            title: "Buyer Consolidation Report",
            description: "Consolidated shipments grouped by buyer/consignee.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/client-followup",
            title: "Client Followup",
            description: "Shipments pending followup with the client.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/clientwise-gp",
            title: "Clientwise GP",
            description: "Provisional vs. actual sale/cost/GP per client.",
            icon: "money",
          },
          {
            href: "/customer-service/reports/clientwise-gp-job-details",
            title: "Clientwise GP With Job Details",
            description: "Clientwise GP broken down to job level.",
            icon: "money",
          },
          {
            href: "/customer-service/reports/consol-report",
            title: "Consol Report",
            description: "Agent-wise consolidation of jobs and shipments.",
            icon: "container",
          },
          {
            href: "/customer-service/reports/dsr-report",
            title: "DSR Report",
            description: "Daily status report across jobs and shipments.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/job-list",
            title: "Job List - CS",
            description: "All jobs with client, routing, and GP detail.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/kpi-report",
            title: "KPI Report for Shipment and Job",
            description: "Milestone checkpoints completed per shipment.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/kpi-status",
            title: "KPI Status with Shipment and Job details",
            description: "One KPI milestone's completed/pending status.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/job-shipment-kpi-details",
            title: "Job and Shipment with KPI Details, Format 1",
            description: "Customs clearance checkpoints per job.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/pending-arrival",
            title: "Pending Arrival",
            description: "Shipments not yet arrived at destination.",
            icon: "radar",
          },
          {
            href: "/customer-service/reports/pending-shipments",
            title: "Pending Shipments",
            description: "Shipments still open / not yet closed.",
            icon: "radar",
          },
          {
            href: "/customer-service/reports/shipment-dsr-format2",
            title: "Shipment DSR Report",
            description: "Import customs-clearance tracking sheet.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/shipment-dsr-format1",
            title: "Shipment DSR Report Format1",
            description: "Extended version of the Shipment DSR Report.",
            icon: "clipboard",
          },
          {
            href: "/customer-service/reports/shipment-monitor",
            title: "Shipment Monitor",
            description: "Shipment-level monitor with GP by branch.",
            icon: "radar",
          },
        ]}
      />
    </div>
  );
}
