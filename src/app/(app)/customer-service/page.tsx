import { ModuleCards } from "@/components/ModuleCards";

export default function CustomerServiceHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Customer Service</h1>
      <ModuleCards
        items={[
          { href: "/customer-service/enquiries", title: "Enquiry Sheet", description: "Client enquiries (pre-quote)" },
        ]}
      />
    </div>
  );
}
