import { randomBytes, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "ffw_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type SessionContext = {
  userId: string;
  username: string;
  displayName: string;
  companyId: string;
  companyName: string;
  branchId: string;
  branchName: string;
  moduleCodes: string[];
};

// Fresa's real app allows exactly one active session per username — a new
// login kills the previous one. Mirror that: wipe prior sessions on login.
export async function createSession(userId: string) {
  await prisma.session.deleteMany({ where: { userId } });

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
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
      user: {
        include: {
          company: true,
          defaultBranch: true,
          moduleAccess: { include: { module: true } },
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) return null;
  if (session.user.status !== "ACTIVE") return null;

  return {
    userId: session.user.id,
    username: session.user.username,
    displayName: session.user.displayName,
    companyId: session.user.companyId,
    companyName: session.user.company.name,
    branchId: session.user.defaultBranchId,
    branchName: session.user.defaultBranch.name,
    moduleCodes: session.user.moduleAccess.map((m) => m.module.code),
  };
}

export async function requireSession(): Promise<SessionContext> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHENTICATED");
  }
  return session;
}
