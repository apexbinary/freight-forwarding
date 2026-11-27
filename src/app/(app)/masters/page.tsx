import { ModuleCards } from "@/components/ModuleCards";
import { MASTER_REGISTRY } from "@/lib/masters/registry";

export default function MastersHomePage() {
  const items = [
    { href: "/masters/organizations", title: "Organizations", description: "Clients, vendors, agents, carriers" },
    ...Object.values(MASTER_REGISTRY).map((def) => ({
      href: `/masters/${def.key}`,
      title: def.pluralLabel,
    })),
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Masters</h1>
      <ModuleCards items={items} />
    </div>
  );
}
