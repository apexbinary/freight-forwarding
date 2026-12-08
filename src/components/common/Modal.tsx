"use client";

import { type ReactNode } from "react";

export function Modal({
  title,
  onClose,
  children,
  footer,
  maxWidthClassName = "max-w-md",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClassName?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 text-left">
      {/* text-left resets text-align inheritance — the trigger button (and
          this modal with it) is often rendered inside a right-aligned table
          cell (e.g. an Actions column), and position:fixed doesn't stop
          text-align from inheriting down the DOM tree. */}
      <div className={`flex max-h-[90vh] w-full ${maxWidthClassName} flex-col rounded-lg border border-border bg-bg-1`}>
        <div className="flex items-center justify-between px-6 pt-6">
          <h2 className="text-base font-semibold text-text">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-text-faint hover:text-text"
          >
            ✕
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-border-soft px-6 py-4">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
