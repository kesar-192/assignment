"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import Logo from "@/components/Logo";

export default function Deactivated() {
  const router = useRouter();
  const [until, setUntil] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/account").then((r) => r.json()).then((d) => setUntil(d.user?.deletionScheduledAt ?? null)); }, []);

  async function restore() {
    const r = await fetch("/api/account/restore", { method: "POST" });
    if (!r.ok) return setErr("Couldn't restore the account. Try again.");
    router.push("/people"); router.refresh();
  }
  return (
    <div className="backdrop grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="card space-y-4 p-8">
          <h1 className="text-3xl font-medium">This account is scheduled for deletion</h1>
          <p className="text-ink/70">{until ? `Your data will be permanently deleted on ${new Date(until).toLocaleDateString([], { dateStyle: "long" })}.` : "Your data will be permanently deleted after the 30-day grace period."} Restore it to keep your profile, contacts and messages. You'll need to reconnect any mailbox or calendar.</p>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <button className="btn-primary w-full" onClick={restore}>Restore my account</button>
          <button className="btn-ghost w-full" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
        </div>
      </div>
    </div>
  );
}
