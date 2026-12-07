import { ModuleCards } from "@/components/ModuleCards";

// 04-reference-field-inventory.md "Reports - Sales" (11 tiles). 8 built;
// Call History and Sales Call Target Customer List are blocked by a
// broken lookup widget in the reference app itself, and Clients Not
// Visited genuinely returns zero rows over a 2+ year range — all three
// have confirmed filters but no confirmed columns, so they're listed
// as not-yet-built placeholders rather than guessed.
export default function SalesReportsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Reports - Sales</h1>
      <ModuleCards
        items={[
          {
            href: "/sales/reports/ar-aging",
            title: "A/R Aging (Clientwise)",
            description: "Receivables ageing by organization, bucketed 0-30 through 151+.",
            icon: "bar-chart",
          },
          { title: "Call History", description: "Blocked by a broken lookup in the reference app's own Client field.", icon: "headset" },
          { title: "Clients Not Visited for 30 days", description: "Genuinely empty in the reference data over a wide date range.", icon: "search" },
          {
            href: "/sales/reports/lost-client",
            title: "Lost Client Report",
            description: "Clients lost by days-since-last-shipment, shipment slippage, or revenue slippage.",
            icon: "clipboard",
          },
          {
            href: "/sales/reports/profitability",
            title: "Profitability Report",
            description: "Salesperson Job Profitability — Sale/Cost/GP per job.",
            icon: "trending-up",
          },
          { title: "Sales Call Target Customer List", description: "Requires a Salesperson lookup likely sharing Call History's broken widget.", icon: "clipboard" },
          {
            href: "/sales/reports/salesperson-performance",
            title: "Salesman Performance Report",
            description: "New Client List, Shipment List, and Outstanding by salesperson.",
            icon: "bar-chart",
          },
          {
            href: "/sales/reports/performance-format1",
            title: "Salesperson Performance Format1",
            description: "Department x month-year pivot of weight, volume, sale, and GP.",
            icon: "bar-chart",
          },
          {
            href: "/sales/reports/salespersonwise-invoice",
            title: "Salespersonwise Invoice",
            description: "Review and verify/reject assigned invoices.",
            icon: "file-text",
          },
          {
            href: "/sales/reports/salespersonwise-voucher",
            title: "Salespersonwise Voucher Report",
            description: "All voucher types, filterable by salesperson.",
            icon: "money",
          },
          {
            href: "/sales/reports/speed-of-invoice",
            title: "Speed of Invoice",
            description: "Days between job posting and invoice raised.",
            icon: "clipboard",
          },
        ]}
      />
    </div>
  );
}
