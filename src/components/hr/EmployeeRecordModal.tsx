"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "@/components/common/Modal";

export function EmployeeRecordModal({
  title,
  action,
  children,
  submitLabel = "Add",
  maxWidthClassName = "max-w-3xl",
}: {
  title: string;
  action: (formData: FormData) => Promise<void>;
  children: ReactNode;
  submitLabel?: string;
  maxWidthClassName?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-4 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
      >
        Add
      </button>
      {open && (
        <Modal title={title} onClose={() => setOpen(false)} maxWidthClassName={maxWidthClassName}>
          <form action={action} onSubmit={() => setOpen(false)} className="flex flex-col gap-3">
            {children}
            <div className="flex justify-end gap-2 border-t border-border-soft pt-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
                {submitLabel}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
