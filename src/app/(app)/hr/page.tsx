import { ModuleCards } from "@/components/ModuleCards";

export default function HrHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">HR</h1>
      <ModuleCards
        items={[
          { href: "/hr/employees", title: "Employees" },
          { href: "/hr/leave-requests", title: "Leave Requests" },
          { href: "/hr/payroll", title: "Payroll" },
        ]}
      />
    </div>
  );
}
