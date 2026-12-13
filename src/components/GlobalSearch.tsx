"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { globalSearch, type SearchResult } from "@/lib/search/globalSearch";

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    function onClickAway(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickAway);
    return () => document.removeEventListener("mousedown", onClickAway);
  }, []);

  function handleChange(value: string) {
    setQuery(value);
    setOpen(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        const r = await globalSearch(value);
        setResults(r);
      });
    }, 250);
  }

  function selectResult(href: string) {
    setOpen(false);
    setQuery("");
    setResults([]);
    router.push(href);
  }

  return (
    <div ref={ref} className="relative hidden items-center gap-1.5 lg:flex">
      <Search size={16} />
      <input
        type="text"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => query.trim().length >= 2 && setOpen(true)}
        placeholder="Search"
        className="h-7 w-32 rounded-md border border-border bg-bg-0 px-2 text-xs"
      />
      {open && query.trim().length >= 2 && (
        <div className="absolute right-0 top-8 z-20 w-72 rounded-md border border-border bg-bg-1 text-left shadow-lg">
          {pending ? (
            <div className="px-3 py-3 text-sm text-text-faint">Searching…</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-3 text-sm text-text-faint">No matches for &quot;{query}&quot;.</div>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {results.map((r) => (
                <li key={`${r.type}-${r.id}`} className="border-b border-border-soft last:border-b-0">
                  <button
                    type="button"
                    onClick={() => selectResult(r.href)}
                    className="flex w-full flex-col gap-0.5 px-3 py-2 text-left text-sm hover:bg-bg-2"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium text-text">{r.label}</span>
                      <span className="text-[10px] uppercase text-text-faint">{r.type}</span>
                    </span>
                    <span className="text-xs text-text-dim">{r.sublabel}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
