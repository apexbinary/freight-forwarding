import { getSession } from "@/lib/auth";
import { MODULES } from "@/lib/modules";
import { ModuleCards } from "@/components/ModuleCards";
import type { IconKey } from "@/lib/icon-map";

const MODULE_HREF: Record<string, string> = {
  MASTERS: "/masters",
  CUSTOMER_SERVICE: "/customer-service",
  DOCUMENTATION: "/documentation",
  QUOTATION: "/quotations",
  ACCOUNTS: "/accounts",
  OPERATIONS: "/operations",
  MANAGEMENT: "/management",
  ADMINISTRATOR: "/administrator",
  HR: "/hr",
  SALES: "/sales",
};

export default async function HomePage() {
  const session = await getSession();
  const moduleCodes = session?.moduleCodes ?? [];
  const items = MODULES.filter((m) => moduleCodes.includes(m.code))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((m) => ({
      href: MODULE_HREF[m.code],
      title: m.name,
      icon: m.icon as IconKey,
    }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Home</h1>
      <ModuleCards items={items} />
    </div>
  );
}
