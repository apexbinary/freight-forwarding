import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { LeftNav } from "@/components/LeftNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar session={session} />
      <div className="flex flex-1">
        <LeftNav moduleCodes={session.moduleCodes} />
        <main className="flex-1 bg-bg-0 p-6">{children}</main>
      </div>
      <footer className="border-t border-border bg-bg-1 px-4 py-2 text-xs text-text-faint">
        {session.username} · {new Date().toLocaleString()} · Powered by Freight Forwarding ERP
      </footer>
    </div>
  );
}
