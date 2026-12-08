import { ModuleCards } from "@/components/ModuleCards";

// 04-reference-field-inventory.md Q5 "Reports - Quotation" — 1 tile, same
// sub-home convention as Reports-Docs/Reports-MIS/Reports-Sales.
export default function ReportsQuotationHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Reports - Quotation</h1>
      <ModuleCards
        items={[
          {
            href: "/quotations/chargewise-report",
            title: "All Quotations Chargewise",
            description: "Quotations with charge lines broken out by charge type.",
            icon: "bar-chart",
          },
        ]}
      />
    </div>
  );
}
