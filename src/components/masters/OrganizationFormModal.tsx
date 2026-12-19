"use client";

import { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { OrganizationForm } from "@/components/masters/OrganizationForm";

type Option = { value: string; label: string };

export function OrganizationFormModal({
  mode,
  action,
  triggerLabel,
  triggerClassName,
  branches,
  organizationGroups,
  ports,
  editingCode,
  initialValues,
}: {
  mode: "create" | "edit";
  action: (
    prevState: { error?: string; path?: string } | undefined,
    formData: FormData
  ) => Promise<{ error?: string; path?: string } | undefined>;
  triggerLabel: string;
  triggerClassName: string;
  branches: Option[];
  organizationGroups: Option[];
  ports: Option[];
  editingCode?: boolean;
  initialValues?: React.ComponentProps<typeof OrganizationForm>["initialValues"];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className={triggerClassName}>
        {triggerLabel}
      </button>
      {open && (
        <Modal
          title={mode === "create" ? "Create Organization" : "Edit Organization"}
          onClose={() => setOpen(false)}
          maxWidthClassName="max-w-5xl"
        >
          <OrganizationForm
            action={action}
            editingCode={editingCode}
            branches={branches}
            organizationGroups={organizationGroups}
            ports={ports}
            initialValues={initialValues}
            onSuccess={() => setOpen(false)}
          />
        </Modal>
      )}
    </>
  );
}
