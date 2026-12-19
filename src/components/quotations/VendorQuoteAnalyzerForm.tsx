"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

type Option = { value: string; label: string };

export function VendorQuoteAnalyzerForm({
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

  useEffect(() => {
    if (state?.path) router.push(state.path);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="mb-6 flex max-w-xl flex-col gap-3">
      <input type="hidden" name="kind" value="VENDOR_QUOTE_COMPARE" />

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
        <label className="text-xs text-text-dim">Vendor Quote 1 *</label>
        <input name="file1" type="file" required />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Vendor Quote 2</label>
        <input name="file2" type="file" />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Vendor Quote 3</label>
        <input name="file3" type="file" />
      </div>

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
