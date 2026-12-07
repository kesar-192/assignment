"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Tour from "@/components/Tour";
import { explainStartup } from "@/lib/startupScore";

interface Founder { id: string; name: string; title: string; email: string | null; emailStatus: string; personId: string | null; met: boolean }
interface Startup { id: string; name: string; website: string; sector: string; stage: string; hq: string; founded: number; engLed: boolean; oneLiner: string; score: number; founders: Founder[] }

const TONE: Record<string, string> = { VERIFIED: "bg-emerald-100 text-emerald-800", RISKY: "bg-amber-100 text-amber-800", INVALID: "bg-red-100 text-red-700", UNKNOWN: "bg-periwinkle-100 text-royal-dark" };
const TOUR = {
  intro: { title: "Welcome to Startups", body: "A short tour of the Fit Score, what the email statuses mean, and how a founder becomes a draft in a daily batch." },
  steps: [
    { target: "fit", title: "Transparent Fit Score", body: "Each startup is scored out of 100: engineering-led product (30), a stage where you can own real work (up to 25), a hard problem domain (20), founded 2012 or later (10), India-based (15). Open “Why this score?” to see every point." },
    { target: "email", title: "Email statuses", body: "Verified: the mailbox answered and the domain isn't catch-all. Risky: the domain accepts any address, so it may bounce. Unknown: the mail server wouldn't say. Invalid: the domain can't receive mail. Only Verified and Risky founders can be added." },
    { target: "add", title: "Add to People", body: "Adding a founder moves them into People, where they're ranked, drafted and tracked. Founders you already met (from Past chats) are flagged and can't be added." },
    { title: "Daily outreach batches", body: "After you review drafts in Messages, choose Schedule all as daily batch. Kindred spreads the sends across business days, up to your daily limit in Account, so nothing goes out as a burst." },
  ],
};

export default function Startups() {
  const [list, setList] = useState<Startup[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const load = async () => setList((await (await fetch("/api/startups")).json()).startups);
  useEffect(() => { load(); }, []);

  async function find(id: string) {
    setBusy(id); setNote("");
    const r = await fetch(`/api/founders/${id}/email`, { method: "POST" });
    setBusy(null);
    if (!r.ok) setNote("Lookup failed. Outbound port 25 may be blocked on this network.");
    load();
  }
  async function add(id: string) {
    const r = await fetch(`/api/founders/${id}/contact`, { method: "POST" });
    const d = await r.json();
    setNote(r.ok ? "Added to People. Find them there to generate a draft." : d.error);
    load();
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-4xl font-medium">Startups</h1>
        <Tour id="startups" intro={TOUR.intro} steps={TOUR.steps} />
      </div>
      <p className="muted mt-1">{list.length} Indian startups, ranked by a transparent fit score. Find a founder's email, then move them into your outreach flow. <Link href="/people" className="text-royal">Go to People</Link></p>
      {note && <p role="status" className="mt-3 text-sm text-royal-dark">{note}</p>}
      <div className="mt-6 space-y-4">
        {list.map((s, si) => (
          <article key={s.id} className="card p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl"><a href={s.website} target="_blank" rel="noreferrer" className="hover:text-royal">{s.name}</a></h2>
              <span data-tour={si === 0 ? "fit" : undefined} className="chip" title="Fit score out of 100">Fit {s.score}</span>
            </div>
            <p className="mt-1 text-ink/70">{s.oneLiner}</p>
            <p className="muted mt-1">{s.sector} · {s.stage} · {s.hq} · est. {s.founded}</p>
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer font-medium text-royal">Why this score?</summary>
              <ul className="mt-2 space-y-1">{explainStartup(s).map((p) => <li key={p.label} className="flex justify-between gap-3"><span>{p.label}</span><span className={p.points ? "font-medium" : "text-ink/40"}>{p.points} / {p.max}</span></li>)}</ul>
            </details>
            <ul className="mt-4 divide-y divide-periwinkle-100">
              {s.founders.map((f, fi) => (
                <li key={f.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-[10rem] font-medium">{f.name}{f.met && <span className="chip ml-2">Already met</span>}</span>
                  <span className="min-w-[14rem] flex-1 text-ink/70">{f.email ?? "No email yet"}</span>
                  <span data-tour={si === 0 && fi === 0 ? "email" : undefined} className={`rounded-full px-2.5 py-1 text-xs font-medium ${TONE[f.emailStatus]}`}>{f.emailStatus[0] + f.emailStatus.slice(1).toLowerCase()}</span>
                  <button className="btn-ghost btn-sm" disabled={busy === f.id} onClick={() => find(f.id)}>{busy === f.id ? "Checking…" : f.email ? "Re-check" : "Find email"}</button>
                  <button data-tour={si === 0 && fi === 0 ? "add" : undefined} className="btn-primary btn-sm" disabled={f.met || !!f.personId || !["VERIFIED", "RISKY"].includes(f.emailStatus)} onClick={() => add(f.id)}>{f.met ? "Already met" : f.personId ? "In People" : "Add to People"}</button>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
