"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Logo from "./Logo";

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const up = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      if (up) {
        const response = await fetch("/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(f),
          signal: AbortSignal.timeout(10000),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          setError(typeof payload.error === "string" ? payload.error : "Signup is temporarily unavailable. Please try again.");
          return;
        }
      }

      const res = await signIn("credentials", { email: f.email, password: f.password, redirect: false });
      if (res?.error) {
        setError("Email or password is incorrect.");
        return;
      }
      router.push(up ? "/onboarding" : "/people");
      router.refresh();
    } catch {
      setError(up ? "Signup is temporarily unavailable. Please try again." : "Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="backdrop grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <form onSubmit={submit} className="card space-y-4 p-8">
          <h1 className="text-3xl font-medium">{up ? "Create your account" : "Welcome back"}</h1>
          {up && <div><label className="label" htmlFor="name">Full name</label><input id="name" className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>}
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="input" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" className="input" required minLength={up ? 8 : 1} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? "One moment…" : up ? "Create account" : "Sign in"}</button>
          {process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true" && (
            <button type="button" className="btn-ghost w-full" onClick={() => signIn("google", { callbackUrl: up ? "/onboarding" : "/people" })}>Continue with Google</button>
          )}
          <p className="text-center text-sm text-ink/60">
            {up ? "Already have an account? " : "New to Kindred? "}
            <Link className="font-medium text-royal" href={up ? "/signin" : "/signup"}>{up ? "Sign in" : "Create an account"}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
