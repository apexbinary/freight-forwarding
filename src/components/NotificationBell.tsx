"use client";

import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";

type NotificationItem = {
  id: string;
  entityType: string;
  channel: string;
  message: string;
  status: string;
  createdAt: Date | string;
};

export function NotificationBell({ items, total }: { items: NotificationItem[]; total: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickAway(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickAway);
    return () => document.removeEventListener("mousedown", onClickAway);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center gap-1 text-text-dim hover:text-text"
        aria-label="Notifications"
      >
        <Bell size={16} />
        <span className="rounded-full bg-bg-2 px-1.5 text-xs">{total}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-md border border-border bg-bg-1 shadow-lg">
          <div className="border-b border-border px-3 py-2 text-xs font-medium text-text-dim">
            Notifications
          </div>
          {items.length === 0 ? (
            <div className="px-3 py-4 text-sm text-text-faint">No notifications yet.</div>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id} className="border-b border-border-soft px-3 py-2 text-sm last:border-b-0">
                  <div className="flex items-center justify-between text-xs text-text-faint">
                    <span>{n.channel}</span>
                    <span>{n.status}</span>
                  </div>
                  <div className="mt-0.5 text-text">{n.message}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
