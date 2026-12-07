"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { STATUSES, statusLabel } from "@/lib/constants";

interface Item {
  id: string; status: string; subject: string; sentAt: string | null; repliedAt: string | null; bookedAt: string | null; notes: string; nextStep: string;
  followUpsSent: number; nextFollowUpAt: string | null; person: { name: string; role: string; firm: string };
}

function Card({ i, mode, act, save }: { i: Item; mode: string; act: (id: string, a: string) => void; save: (id: string, notes: string, nextStep: string) => void }) {
  const [notes, setNotes] = useState(i.notes), [next, setNext] = useState(i.nextStep);
  const dirty = notes !== i.notes || next !== i.nextStep;
  const live = ["SENT", "FOLLOWUP_ACTIVE"].includes(i.status);
  return (
    <article className="card p-4">
      <p className="font-medium">{i.person.name}</p>
      <p className="muted">{i.person.role}, {i.person.firm}</p>
      {i.nextFollowUpAt && live && <p className="mt-2 text-xs text-ink/60">Auto follow-up {i.followUpsSent + 1} on {new Date(i.nextFollowUpAt).toLocaleDateString()}{mode === "test" ? " (test copy to you)" : ""}</p>}
      <label className="sr-only" htmlFor={`n-${i.id}`}>Notes for {i.person.name}</label>
      <textarea id={`n-${i.id}`} rows={2} className="input mt-3 text-xs" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => dirty && save(i.id, notes, next)} />
      <label className="sr-only" htmlFor={`x-${i.id}`}>Next step for {i.person.name}</label>
      <input id={`x-${i.id}`} className="input mt-2 text-xs" placeholder="Next step" value={next} onChange={(e) => setNext(e.target.value)} onBlur={() => dirty && save(i.id, notes, next)} />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {["NEW", "DRAFTED", "SCHEDULED", "BOUNCED"].includes(i.status) && <Link href="/messages" className="btn-ghost btn-sm">Open in Messages</Link>}
        {live && <button className="btn-ghost btn-sm" onClick={() => act(i.id, "mark_replied")}>Got a reply</button>}
        {i.status === "SENT" && <button className="btn-ghost btn-sm" onClick={() => act(i.id, "start_followup")}>Follow up</button>}
        {(live || i.status === "REPLIED") && <button className="btn-ghost btn-sm" onClick={() => act(i.id, "mark_booked")}>Booked</button>}
        {i.status === "BOOKED" && <>
          <button className="btn-ghost btn-sm" onClick={() => act(i.id, "send_thanks")}>Send thanks</button>
          <button className="btn-ghost btn-sm" onClick={() => confirm("Cancel this meeting and restart the follow-up sequence?") && act(i.id, "cancel_booking")}>Cancelled</button>
        </>}
        {["SENT", "FOLLOWUP_ACTIVE", "REPLIED", "BOOKED"].includes(i.status) && <button className="btn-ghost btn-sm" onClick={() => act(i.id, "mark_completed")}>Close</button>}
      </div>
    </article>
  );
}

export default function Pipeline() {
  const [items, setItems] = useState<Item[]>([]);
  const [mode, setMode] = useState("test");
  const [weekly, setWeekly] = useState<{ sent: number; booked: number; goal: number; metric: string } | null>(null);
  const load = useCallback(async () => setItems((await (await fetch("/api/outreach")).json()).items), []);
  useEffect(() => { load(); fetch("/api/account").then((r) => r.json()).then((d) => { setWeekly(d.weekly ?? null); setMode(d.user?.sendMode ?? "test"); }); }, [load]);

  const patch = (id: string, body: object) => fetch(`/api/outreach/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const act = async (id: string, action: string) => { await patch(id, { action }); load(); };
  const save = async (id: string, notes: string, nextStep: string) => { await patch(id, { action: "update_tracking", notes, nextStep }); load(); };

  const sent = items.filter((i) => i.sentAt).length;
  const replied = items.filter((i) => i.repliedAt).length;
  const booked = items.filter((i) => i.bookedAt).length;
  const metrics: [string, string][] = [[mode === "test" ? "Test emails sent" : "Emails sent", String(sent)], ["Replies", sent ? `${replied} (${Math.round((replied / sent) * 100)}%)` : "–"], ["Meetings booked", String(booked)]];

  return (
    <div>
      <h1 className="mb-2 text-4xl font-medium">Pipeline</h1>
      <p className="muted mb-6">Everyone you've shortlisted or contacted, with notes and a next step. {mode === "test" && "Safe test mode is on: “Test sent” means a copy went to you, not to the founder."}</p>
      {weekly && (() => {
        const done = weekly.metric === "chats" ? weekly.booked : weekly.sent;
        const pct = Math.min(100, Math.round((done / weekly.goal) * 100));
        const label = weekly.metric === "chats" ? "coffee chats booked" : "emails sent";
        return (
          <section aria-label="Weekly goal" className="card mb-6 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-sans text-sm font-semibold">This week</h2><Link href="/settings/account#outreach" className="text-sm text-royal hover:underline">Edit goal</Link></div>
            <p className="mt-1 font-serif text-3xl">{done} <span className="text-ink/40">/ {weekly.goal}</span> <span className="font-sans text-base text-ink/60">{label}</span></p>
            <div role="progressbar" aria-valuemin={0} aria-valuemax={weekly.goal} aria-valuenow={Math.min(done, weekly.goal)} aria-label={`Weekly goal: ${done} of ${weekly.goal} ${label}`} className="mt-3 h-3 overflow-hidden rounded-full bg-periwinkle-200">
              <div className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-emerald-500" : "bg-royal"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="muted mt-2">{pct >= 100 ? "Goal reached. Nice work." : `${weekly.goal - done} to go. The week starts Monday.`}</p>
          </section>
        );
      })()}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">{metrics.map(([l, v]) => <div key={l} className="card p-5"><p className="muted">{l}</p><p className="mt-1 font-serif text-4xl">{v}</p></div>)}</div>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STATUSES.map((s) => {
          const col = items.filter((i) => i.status === s);
          return (
            <section key={s} className="w-64 shrink-0" aria-label={statusLabel(s, mode)}>
              <h2 className="mb-3 flex items-baseline justify-between font-sans text-sm font-semibold">{statusLabel(s, mode)}<span className="font-normal text-ink/50">{col.length}</span></h2>
              <div className="space-y-3">
                {col.map((i) => <Card key={i.id + i.notes + i.nextStep} i={i} mode={mode} act={act} save={save} />)}
                {!col.length && <p className="rounded-xl border border-dashed border-periwinkle-300 p-4 text-center text-xs text-ink/40">Empty</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
