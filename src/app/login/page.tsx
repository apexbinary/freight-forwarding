import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/");

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-0 px-4">
      <div className="w-full max-w-sm rounded-lg border border-border bg-bg-1 p-8 shadow-xl">
        <h1 className="mb-1 text-xl font-semibold text-text">Freight Forwarding ERP</h1>
        <p className="mb-6 text-sm text-text-dim">Customer / User Sign On</p>
        <LoginForm />
      </div>
    </div>
  );
}
