import { randomBytes, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "ffw_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const PENDING_LOGIN_COOKIE = "ffw_pending_login";
const PENDING_LOGIN_TTL_MS = 1000 * 60 * 5; // 5 minutes

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type ModulePermission = {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

const FULL_PERMISSION: ModulePermission = { canView: true, canCreate: true, canEdit: true, canDelete: true };
const VIEW_ONLY_PERMISSION: ModulePermission = { canView: true, canCreate: false, canEdit: false, canDelete: false };

export type SessionContext = {
  userId: string;
  username: string;
  displayName: string;
  companyId: string;
  companyName: string;
  branchId: string;
  branchName: string;
  moduleCodes: string[];
  roleId: string | null;
  // Per-module CRUD permissions. A user with no role is unrestricted (full
  // access to any module they're granted) for backward compatibility with
  // admin-style accounts that predate this model.
  permissions: Record<string, ModulePermission>;
};

// Fresa's real app allows exactly one active session per username — a new
// login kills the previous one. Mirror that: wipe prior sessions on login.
export async function createSession(userId: string, branchId?: string) {
  await prisma.session.deleteMany({ where: { userId } });

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: { userId, branchId, tokenHash: hashToken(token), expiresAt },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });
}

// Step 1 of SSO sign-on: verify username/password and park the result as a
// short-lived pending login so step 2 (Company/Initial Branch picker) never
// needs the password back. Returns the company/branch options for step 2.
export async function beginPendingLogin(userId: string) {
  await prisma.pendingLogin.deleteMany({ where: { userId } });

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + PENDING_LOGIN_TTL_MS);

  await prisma.pendingLogin.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
  });

  const store = await cookies();
  store.set(PENDING_LOGIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/login",
  });
}

export async function getPendingLogin() {
  const store = await cookies();
  const token = store.get(PENDING_LOGIN_COOKIE)?.value;
  if (!token) return null;

  const pending = await prisma.pendingLogin.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          company: true,
          defaultBranch: true,
          branchAccess: { include: { branch: true } },
        },
      },
    },
  });

  if (!pending || pending.expiresAt < new Date()) return null;
  return pending;
}

export async function clearPendingLogin() {
  const store = await cookies();
  const token = store.get(PENDING_LOGIN_COOKIE)?.value;
  if (token) {
    await prisma.pendingLogin.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  store.delete(PENDING_LOGIN_COOKIE);
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionContext | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      branch: true,
      user: {
        include: {
          company: true,
          defaultBranch: true,
          moduleAccess: { include: { module: true } },
          role: { include: { permissions: { include: { module: true } } } },
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) return null;
  if (session.user.status !== "ACTIVE") return null;

  const moduleCodes = session.user.moduleAccess.map((m) => m.module.code);
  const permissions: Record<string, ModulePermission> = {};
  for (const code of moduleCodes) {
    if (!session.user.role) {
      permissions[code] = FULL_PERMISSION;
      continue;
    }
    const rolePerm = session.user.role.permissions.find((p) => p.module.code === code);
    permissions[code] = rolePerm
      ? {
          canView: rolePerm.canView,
          canCreate: rolePerm.canCreate,
          canEdit: rolePerm.canEdit,
          canDelete: rolePerm.canDelete,
        }
      : VIEW_ONLY_PERMISSION;
  }

  return {
    userId: session.user.id,
    username: session.user.username,
    displayName: session.user.displayName,
    companyId: session.user.companyId,
    companyName: session.user.company.name,
    branchId: session.branch?.id ?? session.user.defaultBranchId,
    branchName: session.branch?.name ?? session.user.defaultBranch.name,
    moduleCodes,
    roleId: session.user.roleId,
    permissions,
  };
}

export async function requireSession(): Promise<SessionContext> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHENTICATED");
  }
  return session;
}
