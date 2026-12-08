import { ModuleCards } from "@/components/ModuleCards";

// 04-reference-field-inventory.md H5 "Reports - HR" — 1 confirmed tile,
// same sub-home convention as Reports-Docs/Reports-MIS/Reports-Sales.
export default function ReportsHrHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Reports - HR</h1>
      <ModuleCards
        items={[
          {
            href: "/hr/reports/annual-leave",
            title: "Annual Leave Report",
            description: "Leave balance, accrued gratuity/leave salary, and leave history by employee.",
            icon: "calendar",
          },
        ]}
      />
    </div>
  );
}
