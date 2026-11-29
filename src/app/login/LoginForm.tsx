"use client";

import { useActionState } from "react";
import { beginLoginAction, completeLoginAction, type LoginState } from "./actions";

const initialState: LoginState = { step: "credentials" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(beginLoginAction, initialState);

  if (state.step === "branch") {
    return <BranchStep initial={state} />;
  }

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
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Continue to Sign On"}
      </button>
    </form>
  );
}

function BranchStep({ initial }: { initial: Extract<LoginState, { step: "branch" }> }) {
  const [state, formAction, pending] = useActionState(completeLoginAction, initial);
  const branchState = state.step === "branch" ? state : initial;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-text-dim">Company</label>
        <select disabled value={branchState.companyName} className="opacity-80">
          <option>{branchState.companyName}</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="branchId" className="text-xs text-text-dim">
          Initial Branch
        </label>
        <select id="branchId" name="branchId" defaultValue={branchState.defaultBranchId} required>
          {branchState.branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>
      {branchState.error && <p className="text-sm text-danger">{branchState.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Signing on…" : "Sign-On"}
      </button>
    </form>
  );
}
