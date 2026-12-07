import { ModuleCards } from "@/components/ModuleCards";

// 04-reference-field-inventory.md M7 "Reports - MIS" (11 tiles). 8 of 11
// built so far (07's Phase 2 build order); the rest are listed as
// not-yet-built, same convention as other module-home pages (e.g.
// customer-service/page.tsx).
export default function ReportsMisHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Reports - MIS</h1>
      <ModuleCards
        items={[
          {
            href: "/management/reports/all-shipment-summary",
            title: "All Shipment Summary based on GL date",
            description: "List of Bookings, GL-date anchored.",
            icon: "ship",
          },
          {
            href: "/management/reports/client-department-profitability",
            title: "Client Department Wise Profitability",
            description: "Profitability by client and department.",
            icon: "bar-chart",
          },
          {
            href: "/management/reports/client-wise-profitability",
            title: "Client Wise Profitability",
            description: "Profitability by client.",
            icon: "bar-chart",
          },
          {
            href: "/management/reports/consolidated-profitability",
            title: "Consolidated Profitability",
            description: "Job Vouchers Breakup and Job Vouchers All.",
            icon: "bar-chart",
          },
          {
            href: "/management/reports/departmentwise-monthwise-summary",
            title: "Departmentwise Monthwise Summary",
            description: "Shipments, revenue, GP and GP% pivot by month.",
            icon: "bar-chart",
          },
          { title: "KPI Report", description: "KPI records by flight/MAWB/HAWB/job/shipment.", icon: "clipboard" },
          {
            href: "/management/reports/salesman-profitability",
            title: "Salesman Profitability",
            description: "Profitability by salesperson.",
            icon: "trending-up",
          },
          {
            href: "/management/reports/salesperson-departmentwise-performance",
            title: "Salesperson Performance with Departmentwise",
            description: "Pieces, containers, volume and GP by salesperson/department.",
            icon: "trending-up",
          },
          {
            href: "/management/reports/top-n",
            title: "Top-N Report",
            description: "Top clients/departments/jobs by GP.",
            icon: "bar-chart",
          },
          {
            href: "/management/reports/tradelane-profitability",
            title: "TradeLane Profitability",
            description: "Profitability by POR/POF trade lane.",
            icon: "ship",
          },
          {
            href: "/management/reports/weekly-monthly",
            title: "Weekly and Monthly Reports",
            description: "Shipment details, AR/AP ageing, and bank/cash balance.",
            icon: "calendar",
          },
        ]}
      />
    </div>
  );
}
