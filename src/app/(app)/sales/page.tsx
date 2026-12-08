import { ModuleCards } from "@/components/ModuleCards";

export default function SalesHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Sales</h1>
      <ModuleCards
        items={[
          {
            href: "/sales/call-sheet",
            title: "Call Sheet",
            description: "Log salesperson client calls and plan follow-ups.",
            icon: "headset",
          },
          {
            href: "/sales/lead",
            title: "Lead",
            description: "Track prospective clients through the lead pipeline.",
            icon: "trending-up",
          },
          {
            href: "/sales/client-request-list",
            title: "Client Request List",
            description: "View client onboarding requests.",
            icon: "clipboard",
          },
          {
            href: "/sales/rate-charges",
            title: "Rate Charges",
            description: "Maintain the Tariff Sheet of sale/cost charges.",
            icon: "money",
          },
          {
            href: "/sales/sales-budget",
            title: "Sales Budget",
            description: "Plan salesperson targets by period.",
            icon: "bar-chart",
          },
          {
            href: "/sales/shipments-list",
            title: "Shipment List - Sales",
            description: "View all shipments by salesperson, client, and department.",
            icon: "ship",
          },
          {
            href: "/sales/dashboard",
            title: "Sales Dashboard",
            description: "A/R Receivables Ageing Report and GP Statistics.",
            icon: "bar-chart",
          },
          {
            href: "/sales/reports",
            title: "Reports - Sales",
            description: "A/R Aging, Lost Client, Profitability, Salesperson Performance, and more.",
            icon: "clipboard",
          },
          {
            href: "/sales/visiting-card-extractor",
            title: "Visiting Card Data Extractor (AI)",
            description: "Scan a business card and save extracted contact info to an Organization.",
            icon: "scan",
          },
        ]}
      />
    </div>
  );
}
