import { ModuleCards } from "@/components/ModuleCards";

export default function AdministratorHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Administrator</h1>
      <ModuleCards
        items={[
          {
            href: "/administrator/roles",
            title: "Roles & Permissions",
            description: "Per-module CRUD permissions",
            icon: "key",
          },
          {
            href: "/administrator/users",
            title: "Users",
            description: "Assign roles to users",
            icon: "user-cog",
          },
        ]}
      />
    </div>
  );
}
