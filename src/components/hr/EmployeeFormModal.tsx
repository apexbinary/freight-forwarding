"use client";

import { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { EmployeeForm } from "@/components/hr/EmployeeForm";

type Option = { value: string; label: string };

export function EmployeeFormModal({
  mode,
  action,
  triggerLabel,
  triggerClassName,
  branches,
  departmentHeadOptions,
  editingCode,
  initialValues,
}: {
  mode: "create" | "edit";
  action: (prevState: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string } | undefined>;
  triggerLabel: string;
  triggerClassName: string;
  branches: Option[];
  departmentHeadOptions: Option[];
  editingCode?: boolean;
  initialValues?: React.ComponentProps<typeof EmployeeForm>["initialValues"];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className={triggerClassName}>
        {triggerLabel}
      </button>
      {open && (
        <Modal
          title={mode === "create" ? "Create Employee" : "Edit Employee"}
          onClose={() => setOpen(false)}
          maxWidthClassName="max-w-5xl"
        >
          <EmployeeForm
            action={action}
            editingCode={editingCode}
            branches={branches}
            departmentHeadOptions={departmentHeadOptions}
            initialValues={initialValues}
          />
        </Modal>
      )}
    </>
  );
}
