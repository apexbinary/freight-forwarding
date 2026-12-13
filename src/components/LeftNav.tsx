import Link from "next/link";
import { Home, LayoutDashboard } from "lucide-react";
import { MODULES } from "@/lib/modules";
import { ICONS } from "@/lib/icon-map";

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

export function LeftNav({ moduleCodes }: { moduleCodes: string[] }) {
  const visible = MODULES.filter((m) => moduleCodes.includes(m.code)).sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  return (
    <nav className="hidden w-52 shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-border bg-bg-1 p-2 sm:flex">
      <Link
        href="/"
        className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-dim transition hover:bg-bg-2 hover:text-text"
      >
        <Home size={16} className="shrink-0" />
        Home
      </Link>
      <Link
        href="/dashboard"
        className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-dim transition hover:bg-bg-2 hover:text-text"
      >
        <LayoutDashboard size={16} className="shrink-0" />
        Dashboard
      </Link>
      {visible.map((m) => {
        const Icon = ICONS[m.icon as keyof typeof ICONS];
        return MODULE_HREF[m.code] ? (
          <Link
            key={m.code}
            href={MODULE_HREF[m.code]}
            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-dim transition hover:bg-bg-2 hover:text-text"
          >
            {Icon && <Icon size={16} className="shrink-0" />}
            {m.name}
          </Link>
        ) : (
          <span
            key={m.code}
            className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text-faint"
            title="Not built yet"
          >
            {Icon && <Icon size={16} className="shrink-0" />}
            {m.name}
          </span>
        );
      })}
    </nav>
  );
}
