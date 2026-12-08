"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import Logo from "./Logo";

const LINKS = [["/startups", "Startups"], ["/people", "People"], ["/messages", "Messages"], ["/pipeline", "Pipeline"], ["/templates", "Templates"], ["/settings/profile", "Profile"], ["/settings/past-chats", "Past chats"]];

export default function AppNav({ name }: { name: string }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-periwinkle-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-6 py-2.5">
        <Logo href="/people" />
        <nav aria-label="Main" className="order-last -mx-2 flex w-full gap-1 overflow-x-auto px-2 pb-1 [scrollbar-width:none] md:order-none md:mx-0 md:w-auto md:flex-1 md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}
              className="nav-link shrink-0 whitespace-nowrap">{label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link href="/settings/account" aria-current={path.startsWith("/settings/account") ? "page" : undefined} className="nav-link">Account</Link>
          <span className="muted hidden max-w-[10rem] truncate lg:block">{name}</span>
          <button className="btn-ghost btn-sm" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
        </div>
      </div>
    </header>
  );
}
