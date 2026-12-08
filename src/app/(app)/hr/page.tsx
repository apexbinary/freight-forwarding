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
          {
            href: "/hr/salary-upload",
            title: "Salary Upload - Payroll",
            description: "Bulk paste-upload salary rows by period.",
            icon: "upload",
          },
          {
            href: "/hr/reports",
            title: "Reports - HR",
            description: "Annual Leave Report.",
            icon: "clipboard",
          },
        ]}
      />
    </div>
  );
}
