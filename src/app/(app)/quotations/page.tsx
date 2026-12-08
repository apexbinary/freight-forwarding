import { ModuleCards } from "@/components/ModuleCards";

export default function QuotationsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Quotations</h1>
      <ModuleCards
        items={[
          {
            href: "/quotations/list",
            title: "All Quotations",
            description: "View and change quotation status",
            icon: "file-signature",
          },
          {
            href: "/quotations/reports",
            title: "Reports - Quotation",
            description: "All Quotations Chargewise.",
            icon: "bar-chart",
          },
          {
            href: "/masters/online-tariffs",
            title: "Online Tariff Master",
            description: "Standing rate tariffs by branch, department, organization, and origin/destination.",
            icon: "file-signature",
          },
          {
            href: "/quotations/vendor-quotation-analyzer",
            title: "Vendor Quotation Analyzer (AI)",
            description: "Compare multiple vendor quotes for a booking.",
            icon: "scan",
          },
        ]}
      />
    </div>
  );
}
