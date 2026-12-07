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
            href: "/quotations/chargewise-report",
            title: "All Quotations Chargewise",
            description: "Quotations with charge lines broken out by charge type.",
            icon: "bar-chart",
          },
          {
            href: "/masters/online-tariffs",
            title: "Online Tariff Master",
            description: "Standing rate tariffs by branch, department, organization, and origin/destination.",
            icon: "file-signature",
          },
        ]}
      />
    </div>
  );
}
