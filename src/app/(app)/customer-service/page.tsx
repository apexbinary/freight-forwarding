import { ModuleCards } from "@/components/ModuleCards";

export default function CustomerServiceHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Customer Service</h1>
      <ModuleCards
        items={[
          {
            href: "/customer-service/enquiries",
            title: "Enquiry Sheet",
            description: "To maintain your clients enquiry regarding your cargo movement.",
            icon: "file-text",
          },
          {
            href: "/documentation/ai-extraction",
            title: "HBL/HAWB Draft to Shipment – AI",
            description: "Upload HBL/HAWB documents to automatically extract shipment information.",
            icon: "scan",
          },
          {
            href: "/operations/track-trace",
            title: "Shipment Tracking",
            description: "Track shipments details and status within the company.",
            icon: "radar",
          },
          {
            href: "/customer-service/all-shipments",
            title: "All Shipments",
            description: "View all shipments by salesperson, customer, and department.",
            icon: "search",
          },
          {
            href: "/customer-service/pricing-dashboard",
            title: "Pricing Dashboard",
            description: "View Open Enquiry Report and enquiry status-wise statistics.",
            icon: "line-chart",
          },
          {
            href: "/customer-service/sailing-schedule",
            title: "Sailing Schedule",
            description: "Create weekly/monthly schedules of cargo/shipment movements.",
            icon: "ship",
          },
          {
            href: "/customer-service/agent-edi",
            title: "Shipment - Agent EDI",
            description: "Generate and download Agent EDI files.",
            icon: "file-signature",
          },
          {
            href: "/customer-service/shipment-costing-search",
            title: "Shipment Costing Search",
            description: "Search shipments with charges and shipment details.",
            icon: "money",
          },
          {
            href: "/customer-service/dock-schedule",
            title: "Warehouse Dock Schedule Report",
            description: "View and manage warehouse dock schedules.",
            icon: "warehouse",
          },
          {
            href: "/customer-service/reports",
            title: "Reports - CS",
            description: "Agent followup, shipments list, buyer consolidation, and more.",
            icon: "clipboard",
          },
        ]}
      />
    </div>
  );
}
