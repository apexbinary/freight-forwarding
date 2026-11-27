import Link from "next/link";
import { logoutAction } from "@/app/(app)/actions";
import type { SessionContext } from "@/lib/auth";

export function TopBar({ session }: { session: SessionContext }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-bg-1 px-4">
      <Link href="/" className="font-semibold text-text">
        {session.companyName}
      </Link>
      <div className="flex items-center gap-4 text-sm text-text-dim">
        <span>
          {session.displayName} · {session.branchName}
        </span>
        <form action={logoutAction}>
          <button type="submit" className="text-text-dim hover:text-text">
            Log Out
          </button>
        </form>
      </div>
    </header>
  );
}
