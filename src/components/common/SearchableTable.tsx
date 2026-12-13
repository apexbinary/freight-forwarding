"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export type SearchableColumn = {
  key: string;
  label: string;
  align?: "left" | "right";
  className?: string;
};

export type SearchableRow = {
  key: string;
  /** Plain-text blob (lowercased by this component) the search box matches against. */
  search: string;
  cells: Record<string, ReactNode>;
};

type Props = {
  columns: SearchableColumn[];
  rows: SearchableRow[];
  emptyMessage?: string;
  noMatchMessage?: string;
  searchPlaceholder?: string;
  footer?: ReactNode;
};

export function SearchableTable({
  columns,
  rows,
  emptyMessage = "No records yet.",
  noMatchMessage = "No records match your search.",
  searchPlaceholder = "Search…",
  footer,
}: Props) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  // Rows aren't told their detail href explicitly — instead, whichever cell
  // already renders a <Link> (e.g. the enquiry/job/voucher no. column) is
  // reused as the row's destination, so clicking anywhere in the row behaves
  // like clicking that link, without every call site having to repeat its href.
  function handleRowClick(e: React.MouseEvent<HTMLTableRowElement>) {
    const target = e.target as HTMLElement;
    if (target.closest("a, button, input, select, textarea, [role='button']")) return;
    const link = e.currentTarget.querySelector("a[href]") as HTMLAnchorElement | null;
    if (link) router.push(link.getAttribute("href")!);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.search.toLowerCase().includes(q));
  }, [rows, query]);

  return (
    <div>
      {rows.length > 0 && (
        <div className="mb-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full max-w-sm"
            aria-label="Search"
          />
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`whitespace-nowrap px-3 py-2 font-medium ${c.align === "right" ? "text-right" : ""} ${c.className ?? ""}`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-6 text-center text-text-faint">
                  {emptyMessage}
                </td>
              </tr>
            )}
            {rows.length > 0 && filtered.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-6 text-center text-text-faint">
                  {noMatchMessage}
                </td>
              </tr>
            )}
            {filtered.map((row) => (
              <tr
                key={row.key}
                onClick={handleRowClick}
                className="border-t border-border-soft hover:bg-bg-1 has-[a]:cursor-pointer"
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`whitespace-nowrap px-3 py-2 ${c.align === "right" ? "text-right" : ""} ${c.className ?? ""}`}
                  >
                    {row.cells[c.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer}
        </table>
      </div>
    </div>
  );
}
