"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="username" className="text-xs text-text-dim">
          Username
        </label>
        <input id="username" name="username" type="text" autoComplete="username" required />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-xs text-text-dim">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign On"}
      </button>
    </form>
  );
}
