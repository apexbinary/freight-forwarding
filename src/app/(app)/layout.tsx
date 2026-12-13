import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { LeftNav } from "@/components/LeftNav";

export default async function AppLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar session={session} />
      <div className="flex flex-1 min-w-0 overflow-hidden">
        <LeftNav moduleCodes={session.moduleCodes} />
        <main className="min-w-0 flex-1 overflow-y-auto bg-bg-0 p-6">{children}</main>
      </div>
      <footer className="flex flex-wrap text-xs text-white">
        <div className="flex-1 bg-sky-700 px-4 py-2">User : {session.username}</div>
        <div className="flex-1 bg-amber-600 px-4 py-2 text-center">{new Date().toLocaleString()} Asia/Kolkata</div>
        <div className="flex-1 bg-rose-700 px-4 py-2 text-right">Powered by Freight Forwarding ERP</div>
      </footer>
      {modal}
    </div>
  );
}
