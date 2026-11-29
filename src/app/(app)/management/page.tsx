import { ModuleCards } from "@/components/ModuleCards";

export default function ManagementHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Management</h1>
      <ModuleCards
        items={[
          {
            href: "/management/dashboard",
            title: "Management Dashboard",
            description: "Funnel, GP by month, top customers, and TEU volume",
            icon: "bar-chart",
          },
        ]}
      />
    </div>
  );
}
