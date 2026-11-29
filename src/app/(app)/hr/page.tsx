import { ModuleCards } from "@/components/ModuleCards";

export default function HrHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">HR</h1>
      <ModuleCards
        items={[
          { href: "/hr/employees", title: "Employees", description: "Employee master records", icon: "users" },
          {
            href: "/hr/leave-requests",
            title: "Leave Requests",
            description: "Apply, approve, and reject leave",
            icon: "calendar",
          },
          {
            href: "/hr/payroll",
            title: "Payroll",
            description: "Generate and track monthly salary payments",
            icon: "wallet",
          },
        ]}
      />
    </div>
  );
}
