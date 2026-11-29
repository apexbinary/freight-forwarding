import Link from "next/link";
import { ICONS, type IconKey } from "@/lib/icon-map";

export type ModuleCardItem = {
  href?: string;
  title: string;
  description?: string;
  icon?: IconKey;
};

// Cycled per card, matching the varied colored icon badges in the source app's
// module-home card grid.
const BADGE_COLORS = [
  "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
  "bg-teal-100 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400",
  "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
  "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  "bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400",
];

export function ModuleCards({ items }: { items: ModuleCardItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item, i) => {
        const Icon = item.icon ? ICONS[item.icon] : null;
        const badge = BADGE_COLORS[i % BADGE_COLORS.length];

        const body = (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className={`font-medium ${item.href ? "text-text" : "text-text-dim"}`}>{item.title}</div>
              {Icon && (
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    item.href ? badge : "bg-bg-2 text-text-faint"
                  }`}
                >
                  <Icon size={18} />
                </span>
              )}
            </div>
            <div className={`mt-1 text-sm ${item.href ? "text-text-dim" : "text-text-faint"}`}>
              {item.href ? item.description : "Not built yet"}
            </div>
          </>
        );

        return item.href ? (
          <Link
            key={item.title}
            href={item.href}
            className="rounded-lg border border-border bg-bg-1 p-4 transition hover:border-accent hover:bg-bg-2"
          >
            {body}
          </Link>
        ) : (
          <div
            key={item.title}
            className="cursor-not-allowed rounded-lg border border-border-soft bg-bg-1/50 p-4 opacity-60"
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}
