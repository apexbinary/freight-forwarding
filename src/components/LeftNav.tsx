import Link from "next/link";
import { MODULES } from "@/lib/modules";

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
};

export function LeftNav({ moduleCodes }: { moduleCodes: string[] }) {
  const visible = MODULES.filter((m) => moduleCodes.includes(m.code)).sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  return (
    <nav className="hidden w-48 shrink-0 flex-col gap-0.5 border-r border-border bg-bg-1 p-2 sm:flex">
      <Link
        href="/"
        className="rounded-md px-3 py-2 text-sm text-text-dim transition hover:bg-bg-2 hover:text-text"
      >
        Home
      </Link>
      {visible.map((m) =>
        MODULE_HREF[m.code] ? (
          <Link
            key={m.code}
            href={MODULE_HREF[m.code]}
            className="rounded-md px-3 py-2 text-sm text-text-dim transition hover:bg-bg-2 hover:text-text"
          >
            {m.name}
          </Link>
        ) : (
          <span
            key={m.code}
            className="cursor-not-allowed rounded-md px-3 py-2 text-sm text-text-faint"
            title="Not built yet"
          >
            {m.name}
          </span>
        )
      )}
    </nav>
  );
}
