"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Option = { value: string; label: string };

const KIND_OPTIONS = [
  { value: "SINGLE_FILE", label: "Single File (with provider choice)" },
  { value: "TWO_FILE_COMPARE", label: "Two-File Comparison" },
  { value: "N_FILE_COMPARE", label: "Multi-File Comparison" },
];

export function AiExtractionForm({
  action,
  bookings,
}: {
  action: (
    prevState: { error?: string; path?: string } | undefined,
    formData: FormData
  ) => Promise<{ error?: string; path?: string } | undefined>;
  bookings: Option[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);
  const [kind, setKind] = useState("SINGLE_FILE");

  useEffect(() => {
    if (state?.path) router.push(state.path);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="mb-6 flex max-w-2xl flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Booking</label>
        <select name="bookingId" required defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {bookings.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Extraction Type</label>
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          {KIND_OPTIONS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
      </div>

      {kind === "SINGLE_FILE" && (
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Provider</label>
          <select name="provider" defaultValue="">
            <option value="">—</option>
            <option value="CHATGPT">ChatGPT</option>
            <option value="GEMINI">Gemini</option>
          </select>
        </div>
      )}

      {kind === "TWO_FILE_COMPARE" && (
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">Comparison Query</label>
          <input name="query" placeholder="e.g. Do the HBL and MBL weights match?" />
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">File 1 {kind !== "N_FILE_COMPARE" ? "*" : ""}</label>
        <input name="file1" type="file" required />
      </div>
      {kind !== "SINGLE_FILE" && (
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">File 2</label>
          <input name="file2" type="file" />
        </div>
      )}
      {kind === "N_FILE_COMPARE" && (
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">File 3</label>
          <input name="file3" type="file" />
        </div>
      )}

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
