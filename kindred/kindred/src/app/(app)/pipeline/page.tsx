"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { STATUSES, STATUS_LABELS } from "@/lib/constants";

interface Item {
  id: string; status: string; subject: string; sentAt: string | null; repliedAt: string | null; bookedAt: string | null;
  followUpsSent: number; nextFollowUpAt: string | null; person: { name: string; role: string; firm: string };
}

export default function Pipeline() {
  const [items, setItems] = useState<Item[]>([]);
  const load = useCallback(async () => setItems((await (await fetch("/api/outreach")).json()).items), []);
  const [weekly, setWeekly] = useState<{ sent: number; booked: number; goal: number; metric: string } | null>(null);
  useEffect(() => { load(); fetch("/api/account").then((r) => r.json()).then((d) => setWeekly(d.weekly ?? null)); }, [load]);

  const act = async (id: string, action: string) => { await fetch(`/api/outreach/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }); load(); };
  const sent = items.filter((i) => i.sentAt).length;
  const replied = items.filter((i) => i.repliedAt).length;
  const booked = items.filter((i) => i.bookedAt).length;
  const metrics: [string, string][] = [["Emails sent", String(sent)], ["Reply rate", sent ? `${Math.round((replied / sent) * 100)}%` : "–"], ["Coffee chats booked", String(booked)]];

  return (
    <div>
      <h1 className="mb-6 text-4xl font-medium">Pipeline</h1>
      {weekly && (() => {
        const done = weekly.metric === "chats" ? weekly.booked : weekly.sent;
        const pct = Math.min(100, Math.round((done / weekly.goal) * 100));
        const label = weekly.metric === "chats" ? "coffee chats booked" : "emails sent";
        return (
          <section aria-label="Weekly goal" className="card mb-6 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-sans text-sm font-semibold">This week</h2>
              <Link href="/settings/account#outreach" className="text-sm text-royal hover:underline">Edit goal</Link>
            </div>
            <p className="mt-1 font-serif text-3xl">{done} <span className="text-ink/40">/ {weekly.goal}</span> <span className="font-sans text-base text-ink/60">{label}</span></p>
            <div role="progressbar" aria-valuemin={0} aria-valuemax={weekly.goal} aria-valuenow={Math.min(done, weekly.goal)} aria-label={`Weekly goal: ${done} of ${weekly.goal} ${label}`} className="mt-3 h-3 overflow-hidden rounded-full bg-periwinkle-200">
              <div className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-emerald-500" : "bg-royal"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="muted mt-2">{pct >= 100 ? "Goal reached. Nice work." : `${weekly.goal - done} to go. The week starts Monday.`}</p>
          </section>
        );
      })()}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {metrics.map(([l, v]) => <div key={l} className="card p-5"><p className="muted">{l}</p><p className="mt-1 font-serif text-4xl">{v}</p></div>)}
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STATUSES.map((s) => {
          const col = items.filter((i) => i.status === s);
          return (
            <section key={s} className="w-64 shrink-0" aria-label={STATUS_LABELS[s]}>
              <h2 className="mb-3 flex items-baseline justify-between font-sans text-sm font-semibold">{STATUS_LABELS[s]}<span className="font-normal text-ink/50">{col.length}</span></h2>
              <div className="space-y-3">
                {col.map((i) => (
                  <article key={i.id} className="card p-4">
                    <p className="font-medium">{i.person.name}</p>
                    <p className="muted">{i.person.role}, {i.person.firm}</p>
                    {i.repliedAt && <span className="chip mt-2">Replied</span>}
                    {i.nextFollowUpAt && !i.repliedAt && <p className="mt-2 text-xs text-ink/60">Follow-up {i.followUpsSent + 1} on {new Date(i.nextFollowUpAt).toLocaleDateString()}</p>}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {["SENT", "FOLLOWUP_ACTIVE"].includes(i.status) && <>
                        {!i.repliedAt && <button className="btn-ghost btn-sm" onClick={() => act(i.id, "mark_replied")}>Replied</button>}
                        <button className="btn-ghost btn-sm" onClick={() => act(i.id, "mark_booked")}>Booked</button>
                      </>}
                      {i.status === "BOOKED" && <>
                        <button className="btn-ghost btn-sm" onClick={() => act(i.id, "send_thanks")}>Send thanks</button>
                        <button className="btn-ghost btn-sm" onClick={() => confirm("Cancel this meeting and restart the follow-up sequence?") && act(i.id, "cancel_booking")}>Cancelled</button>
                      </>}
                      {!["COMPLETED", "NEW", "DRAFTED", "SCHEDULED", "BOUNCED"].includes(i.status) && <button className="btn-ghost btn-sm" onClick={() => act(i.id, "mark_completed")}>Complete</button>}
                    </div>
                  </article>
                ))}
                {!col.length && <p className="rounded-xl border border-dashed border-periwinkle-300 p-4 text-center text-xs text-ink/40">Empty</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
