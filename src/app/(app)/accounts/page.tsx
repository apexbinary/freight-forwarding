import { ModuleCards } from "@/components/ModuleCards";

export default function AccountsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Accounts</h1>
      <ModuleCards
        items={[
          {
            href: "/accounts/vouchers/sales-invoice",
            title: "Sales Invoice",
            description: "Raise and post sales invoices",
            icon: "receipt",
          },
          {
            href: "/accounts/vouchers/purchase-invoice",
            title: "Purchase Invoice",
            description: "Raise and post purchase invoices",
            icon: "receipt",
          },
          {
            href: "/accounts/vouchers/receipt-voucher",
            title: "Receipt Voucher",
            description: "Record customer receipts",
            icon: "credit-card",
          },
          {
            href: "/accounts/vouchers/payment-voucher",
            title: "Payment Voucher",
            description: "Record vendor payments",
            icon: "credit-card",
          },
          {
            href: "/accounts/receivables",
            title: "Accounts Receivable",
            description: "Outstanding by client",
            icon: "money",
          },
          {
            href: "/accounts/payables",
            title: "Accounts Payable",
            description: "Outstanding by vendor",
            icon: "money",
          },
          {
            href: "/accounts/trial-balance",
            title: "Trial Balance",
            description: "GL account balances",
            icon: "scale",
          },
          {
            href: "/masters/chart-of-accounts",
            title: "Chart of Accounts",
            description: "Set up GL account codes",
            icon: "database",
          },
        ]}
      />
    </div>
  );
}
