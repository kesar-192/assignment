"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import Logo from "./Logo";

const LINKS = [["/startups", "Startups"], ["/people", "People"], ["/messages", "Messages"], ["/pipeline", "Pipeline"], ["/templates", "Templates"], ["/settings/profile", "Profile"], ["/settings/past-chats", "Past chats"]];

export default function AppNav({ name }: { name: string }) {
  const path = usePathname();
  return (
    <header className="border-b border-periwinkle-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-3">
        <Logo href="/people" />
        <nav className="flex flex-1 flex-wrap gap-1 text-sm font-medium">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 ${path.startsWith(href) ? "bg-periwinkle-200 text-royal-dark" : "hover:bg-periwinkle-100"}`}>{label}</Link>
          ))}
        </nav>
        <Link href="/settings/account" aria-current={path.startsWith("/settings/account") ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-sm font-medium ${path.startsWith("/settings/account") ? "bg-periwinkle-200 text-royal-dark" : "hover:bg-periwinkle-100"}`}>Account</Link>
        <span className="muted hidden sm:block">{name}</span>
        <button className="btn-ghost btn-sm" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
      </div>
    </header>
  );
}
