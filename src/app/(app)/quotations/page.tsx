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
        ]}
      />
    </div>
  );
}
