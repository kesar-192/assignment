"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import StatusChip from "./StatusChip";
import ScoreRing from "./ScoreRing";
import { SkeletonCards } from "./Skeleton";

interface Reason { type: string; text: string; points: number; genuine: boolean }
interface Detail {
  id: string; name: string; role: string; bio: string; linkedinUrl: string; education: string[]; pastCompanies: string[];
  startup: { name: string; website: string; oneLiner: string; whyFit: string; sector: string; stage: string; hq: string; founded: number; tags: string[]; fit: number; fitBreakdown: { label: string; points: number; max: number }[] };
  match: { score: number; reasons: Reason[] };
  email: { address: string | null; status: string; candidates: { email: string; status: string; reason: string }[] };
  outreach: { id: string; status: string } | null; completed: boolean;
}

/** Profile view: who the founder is, the company context, and exactly how you overlap. */
export default function PersonDrawer({ id, onClose, onGenerate, mode = "test" }: { id: string; onClose: () => void; onGenerate: (id: string) => void; mode?: string }) {
  const [d, setD] = useState<Detail | null>(null);
  useEffect(() => { setD(null); fetch(`/api/people/${id}`).then((r) => r.json()).then(setD); }, [id]);
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onClose]);
  const reasons = d?.match.reasons.filter((r) => r.points > 0) ?? [];

  return (
    <div className="anim-fade fixed inset-0 z-40 flex justify-end bg-ink/30" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Founder profile" className="anim-drawer h-full w-full max-w-lg overflow-y-auto overscroll-contain bg-white p-6 shadow-pop sm:p-8" onClick={(e) => e.stopPropagation()}>
        <button className="btn-ghost btn-sm float-right" onClick={onClose}>Close</button>
        {!d ? (
          <div className="pt-2"><SkeletonCards count={4} height="h-16" /></div>
        ) : (
          <>
            <h2 className="text-3xl">{d.name}</h2>
            <p className="mt-1 text-ink/70">{d.role} at {d.startup.name}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ScoreRing value={d.match.score} />
              {d.outreach && <StatusChip status={d.completed ? "COMPLETED" : d.outreach.status} mode={mode} />}
              <a className="text-sm font-medium text-royal hover:underline" href={d.linkedinUrl} target="_blank" rel="noreferrer">Find on LinkedIn</a>
            </div>

            <h3 className="eyebrow mt-8">Why this person is relevant to you</h3>
            <ul className="mt-2 space-y-2">
              {reasons.map((r) => (
                <li key={r.type + r.text} className="flex items-start justify-between gap-3 rounded-xl border border-periwinkle-100 bg-periwinkle-50 px-3 py-2.5 text-sm">
                  <span>{r.text}{r.genuine && <span className="ml-2 text-xs text-royal">used in your email</span>}</span><span className="shrink-0 font-semibold tabular-nums text-royal-dark">+{r.points}</span>
                </li>
              ))}
            </ul>
            <p className="muted mt-2">Points add up to the match score (max 100). Only real overlaps are used as hooks in drafted emails.</p>

            <h3 className="eyebrow mt-8">Background</h3>
            {d.education.length || d.pastCompanies.length ? (
              <ul className="mt-2 space-y-1 text-sm">
                {d.education.map((e) => <li key={e}><span className="font-medium">Studied at</span> {e}</li>)}
                {d.pastCompanies.map((c) => <li key={c}><span className="font-medium">Previously at</span> {c}</li>)}
              </ul>
            ) : <p className="muted mt-2">No public education or past-employer details in the sample data. Matches here rely on the company instead.</p>}
            {d.bio && <p className="mt-2 text-sm text-ink/80">{d.bio}</p>}

            <h3 className="eyebrow mt-8">Company</h3>
            <p className="mt-2 font-serif text-xl">{d.startup.name}</p>
            <p className="mt-1 text-sm text-ink/80">{d.startup.oneLiner}</p>
            <p className="muted mt-1">{d.startup.sector} · {d.startup.stage} · {d.startup.hq} · est. {d.startup.founded}</p>
            {d.startup.whyFit && <p className="mt-2 text-sm"><span className="font-medium">Why it's a fit: </span>{d.startup.whyFit}</p>}
            <details className="mt-2 text-sm"><summary className="cursor-pointer font-medium text-royal">Startup Fit Score {d.startup.fit}/100: why?</summary>
              <ul className="mt-2 space-y-1">{d.startup.fitBreakdown.map((p) => <li key={p.label} className="flex justify-between"><span>{p.label}</span><span className={p.points ? "font-medium" : "text-ink/40"}>{p.points} / {p.max}</span></li>)}</ul></details>

            <h3 className="eyebrow mt-8">Email</h3>
            <p className="mt-1 text-sm">{d.email.address ? <><span className="font-mono">{d.email.address}</span> <span className="chip ml-2">{d.email.status.toLowerCase()}</span></> : <span className="text-ink/60">Not checked yet. <Link href="/startups" className="text-royal">Find it on Startups</Link>.</span>}</p>
            {mode === "test" && <p className="muted mt-1">Safe test mode: emails are never sent to this address. Test sends go to you.</p>}

            {d.outreach && d.outreach.status !== "NEW" ? <Link href="/messages" className="btn-primary mt-8 w-full">Open draft in Messages</Link>
              : <button className="btn-primary mt-8 w-full" disabled={d.completed} onClick={() => onGenerate(d.id)}>{d.completed ? "Already met" : "Generate draft"}</button>}
          </>
        )}
      </aside>
    </div>
  );
}
