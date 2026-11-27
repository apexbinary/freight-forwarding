import { ModuleCards } from "@/components/ModuleCards";

export default function AccountsHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Accounts</h1>
      <ModuleCards
        items={[
          { href: "/accounts/vouchers/sales-invoice", title: "Sales Invoice" },
          { href: "/accounts/vouchers/purchase-invoice", title: "Purchase Invoice" },
          { href: "/accounts/vouchers/receipt-voucher", title: "Receipt Voucher" },
          { href: "/accounts/vouchers/payment-voucher", title: "Payment Voucher" },
          { href: "/accounts/receivables", title: "Accounts Receivable", description: "Outstanding by client" },
          { href: "/accounts/payables", title: "Accounts Payable", description: "Outstanding by vendor" },
        ]}
      />
    </div>
  );
}
