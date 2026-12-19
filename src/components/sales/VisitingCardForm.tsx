"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

type Option = { value: string; label: string };

export function VisitingCardForm({
  action,
  organizations,
}: {
  action: (
    prevState: { error?: string; path?: string } | undefined,
    formData: FormData
  ) => Promise<{ error?: string; path?: string } | undefined>;
  organizations: Option[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);

  useEffect(() => {
    if (state?.path) router.push(state.path);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="mb-6 flex max-w-xl flex-col gap-3">
      <input type="hidden" name="kind" value="VISITING_CARD" />

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Organization</label>
        <select name="organizationId" required defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {organizations.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Provider</label>
        <select name="provider" defaultValue="">
          <option value="">—</option>
          <option value="CHATGPT">ChatGPT</option>
          <option value="GEMINI">Gemini</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Visiting Card Image *</label>
        <input name="file1" type="file" accept="image/*" required />
      </div>

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Scanning…" : "Scan Visiting Card"}
      </button>
    </form>
  );
}
