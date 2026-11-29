import Link from "next/link";
import { BookOpen, Search, HelpCircle, UserCircle, LogOut } from "lucide-react";
import { logoutAction } from "@/app/(app)/actions";
import type { SessionContext } from "@/lib/auth";
import { getRecentNotifications } from "@/lib/notifications";
import { NotificationBell } from "@/components/NotificationBell";

export async function TopBar({ session }: { session: SessionContext }) {
  const { items, total } = await getRecentNotifications(session.companyId);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-bg-1 px-4">
      <Link href="/" className="font-semibold text-text">
        {session.companyName}
      </Link>
      <div className="flex items-center gap-5 text-sm text-text-dim">
        <NotificationBell items={items} total={total} />
        <a
          href="https://fresatechnologies.com"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 hover:text-text"
          title="Blog"
        >
          <BookOpen size={16} />
          <span className="hidden md:inline">Blog</span>
        </a>
        <span className="hidden items-center gap-1.5 lg:flex" title="Search is not wired up in this clone">
          <Search size={16} />
          <input
            type="text"
            disabled
            placeholder="Search"
            className="h-7 w-32 cursor-not-allowed rounded-md border border-border bg-bg-0 px-2 text-xs"
          />
        </span>
        <span className="flex items-center gap-1" title={session.branchName}>
          <UserCircle size={16} />
          {session.displayName}
        </span>
        <button type="button" className="flex items-center gap-1 hover:text-text" title="Help">
          <HelpCircle size={16} />
          <span className="hidden md:inline">Help</span>
        </button>
        <form action={logoutAction}>
          <button type="submit" className="flex items-center gap-1 text-text-dim hover:text-text">
            <LogOut size={16} />
            Log Out
          </button>
        </form>
      </div>
    </header>
  );
}
