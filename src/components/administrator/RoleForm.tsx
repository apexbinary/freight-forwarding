"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

type ActionResult = { error?: string; ok?: true; roleId?: string } | undefined;

export function RoleForm({
  action,
}: {
  action: (prevState: ActionResult, formData: FormData) => Promise<ActionResult>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok && state.roleId) {
      router.push(`/administrator/roles/${state.roleId}`);
    }
  }, [state, router]);

  return (
    <form action={formAction} className="mb-6 flex max-w-xl gap-2">
      <input name="name" placeholder="Role name (e.g. Viewer)" required className="flex-1" />
      <input name="description" placeholder="Description (optional)" className="flex-1" />
      <button type="submit" disabled={pending} className="rounded-md bg-accent px-3 py-1.5 text-sm text-white disabled:opacity-60">
        {pending ? "Creating…" : "Create"}
      </button>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
