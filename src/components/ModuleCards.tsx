import Link from "next/link";

export type ModuleCardItem = {
  href?: string;
  title: string;
  description?: string;
};

export function ModuleCards({ items }: { items: ModuleCardItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) =>
        item.href ? (
          <Link
            key={item.title}
            href={item.href}
            className="rounded-lg border border-border bg-bg-1 p-4 transition hover:border-accent hover:bg-bg-2"
          >
            <div className="font-medium text-text">{item.title}</div>
            {item.description && (
              <div className="mt-1 text-sm text-text-dim">{item.description}</div>
            )}
          </Link>
        ) : (
          <div
            key={item.title}
            className="cursor-not-allowed rounded-lg border border-border-soft bg-bg-1/50 p-4 opacity-60"
          >
            <div className="font-medium text-text-dim">{item.title}</div>
            <div className="mt-1 text-sm text-text-faint">Not built yet</div>
          </div>
        )
      )}
    </div>
  );
}
