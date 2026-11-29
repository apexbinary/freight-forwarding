"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword, beginPendingLogin, getPendingLogin, clearPendingLogin } from "@/lib/auth";

export type LoginState =
  | { step: "credentials"; error?: string }
  | {
      step: "branch";
      companyName: string;
      defaultBranchId: string;
      branches: { id: string; name: string }[];
      error?: string;
    };

// Step 1 of the SSO flow: verify username/password, then hand off to the
// Company/Initial Branch picker (step 2) via a short-lived pending-login
// cookie — mirrors the real app's "Continue to Sign On" -> "Company List" flow.
export async function beginLoginAction(_prevState: LoginState | undefined, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { step: "credentials", error: "Username and password are required." };
  }

  const user = await prisma.user.findFirst({
    where: { username, status: "ACTIVE" },
    include: { company: true, defaultBranch: true, branchAccess: { include: { branch: true } } },
  });

  if (!user) {
    return { step: "credentials", error: "Invalid username or password." };
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return { step: "credentials", error: "Invalid username or password." };
  }

  await beginPendingLogin(user.id);

  const branchMap = new Map(user.branchAccess.map((a) => [a.branch.id, a.branch.name]));
  branchMap.set(user.defaultBranch.id, user.defaultBranch.name);

  return {
    step: "branch",
    companyName: user.company.name,
    defaultBranchId: user.defaultBranchId,
    branches: Array.from(branchMap, ([id, name]) => ({ id, name })).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  };
}

// Step 2: user has already authenticated (step 1); just finalize the session
// against the branch they picked.
export async function completeLoginAction(prevState: LoginState | undefined, formData: FormData): Promise<LoginState> {
  const pending = await getPendingLogin();
  if (!pending) {
    return { step: "credentials", error: "Your sign-on session expired. Please sign in again." };
  }

  const branchId = String(formData.get("branchId") ?? "");
  const validBranchIds = new Set([
    pending.user.defaultBranchId,
    ...pending.user.branchAccess.map((a) => a.branchId),
  ]);

  if (!validBranchIds.has(branchId)) {
    return {
      step: "branch",
      companyName: pending.user.company.name,
      defaultBranchId: pending.user.defaultBranchId,
      branches: [pending.user.defaultBranch, ...pending.user.branchAccess.map((a) => a.branch)].map((b) => ({
        id: b.id,
        name: b.name,
      })),
      error: "Please select a valid branch.",
    };
  }

  await createSession(pending.userId, branchId);
  await clearPendingLogin();
  redirect("/");
}
