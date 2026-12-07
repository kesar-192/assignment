"use client";
import { useCallback, useEffect, useState } from "react";
import General from "@/components/account/General";
import OutreachSettings from "@/components/account/OutreachSettings";
import DataDeletion from "@/components/account/DataDeletion";
import type { Account } from "@/components/account/types";

const SECTIONS = [["general", "General"], ["outreach", "Outreach"], ["data", "Data & Deletion"]];

export default function AccountPage() {
  const [acct, setAcct] = useState<Account | null>(null);
  const reload = useCallback(async () => { setAcct(await (await fetch("/api/account")).json()); }, []);
  useEffect(() => { reload(); }, [reload]);

  // jump to the section named in the URL (e.g. #outreach after an OAuth redirect) once content has rendered
  useEffect(() => { if (acct && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView(); }, [acct === null]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!acct) return <p className="muted">Loading your account…</p>;
  return (
    <div className="mx-auto max-w-5xl lg:grid lg:grid-cols-[180px_1fr] lg:gap-12">
      <nav aria-label="Account sections" className="sticky top-0 z-20 -mx-6 mb-6 flex gap-2 overflow-x-auto bg-periwinkle-100/90 px-6 py-3 backdrop-blur lg:top-8 lg:mx-0 lg:mb-0 lg:flex-col lg:self-start lg:bg-transparent lg:p-0">
        <h1 className="sr-only">Account</h1>
        {SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-4 py-2 text-sm font-medium hover:bg-white lg:rounded-xl">{label}</a>)}
      </nav>
      <div className="space-y-14 pb-24">
        <General acct={acct} reload={reload} />
        <OutreachSettings acct={acct} reload={reload} />
        <DataDeletion acct={acct} reload={reload} />
      </div>
    </div>
  );
}
