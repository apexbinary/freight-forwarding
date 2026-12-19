"use client";

import { useState } from "react";

export function TabStrip({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.key);

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-x-3 gap-y-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActive(tab.key)}
            className={`whitespace-nowrap px-1 py-2 text-sm transition ${
              active === tab.key
                ? "border-b-2 border-accent text-text"
                : "text-text-dim hover:text-text"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div>{tabs.find((t) => t.key === active)?.content}</div>
    </div>
  );
}
