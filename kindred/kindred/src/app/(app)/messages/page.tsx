"use client";
import { useCallback, useEffect, useState } from "react";
import StatusChip from "@/components/StatusChip";

interface Item {
  id: string; status: string; subject: string; body: string; signature: string; toEmail: string; scheduledAt: string | null;
  bounceReason: string | null; bounceCount: number; retryAt: string | null; sentVia: string | null;
  person: { name: string; role: string; firm: string; email: string; altEmail: string | null };
}
const TABS: [string, string[]][] = [["Drafts", ["NEW", "DRAFTED"]], ["Scheduled", ["SCHEDULED"]], ["Sent", ["SENT", "FOLLOWUP_ACTIVE", "BOOKED", "COMPLETED"]], ["Bounced", ["BOUNCED"]]];

export default function Messages() {
  const [items, setItems] = useState<Item[]>([]);
  const [tab, setTab] = useState(0);
  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Item | null>(null);
  const [when, setWhen] = useState("");
  const [alt, setAlt] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => setItems((await (await fetch("/api/outreach")).json()).items), []);
  useEffect(() => { load(); }, [load]);

  const list = items.filter((i) => TABS[tab][1].includes(i.status) && (i.status !== "NEW" || i.subject));
  useEffect(() => { const it = items.find((i) => i.id === selId) ?? null; setDraft(it ? { ...it } : null); setNote(""); setAlt(it?.person.altEmail ?? ""); }, [selId, items]);

  async function act(action: string, extra: object = {}) {
    if (!draft) return;
    setBusy(true); setNote("");
    const r = await fetch(`/api/outreach/${draft.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, subject: draft.subject, body: draft.body, signature: draft.signature, toEmail: draft.toEmail, ...extra }),
    });
    const d = await r.json();
    setBusy(false);
    setNote(r.ok
      ? ({ save: "Draft saved.", test_copy: "Preview sent to your inbox.", send_now: "Sent.", schedule: d.snapped ? "Moved to the next business-hours slot and scheduled." : "Scheduled.", switch_email: "Sent to the alternate address.", unschedule: "Moved back to drafts." } as Record<string, string>)[action] ?? "Done."
      : d.error ?? "That didn't work.");
    load();
  }
  async function copyEmail() {
    if (!draft) return;
    const text = `To: ${draft.toEmail}\nSubject: ${draft.subject}\n\n${draft.body.trim()}\n\n${draft.signature.trim()}`;
    try { await navigator.clipboard.writeText(text); setNote("Copied. Paste it into your email app."); } catch { setNote("Couldn't copy automatically. Select the text and copy it."); }
  }
  async function batch() {
    setBusy(true); setNote("");
    const r = await fetch("/api/outreach/batch", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const d = await r.json(); setBusy(false);
    setNote(d.scheduled ? `${d.scheduled} draft${d.scheduled > 1 ? "s" : ""} scheduled from ${new Date(d.first).toLocaleDateString()} to ${new Date(d.last).toLocaleDateString()}, within your daily limit.${d.skippedAlreadyMet ? ` ${d.skippedAlreadyMet} skipped (already met).` : ""}` : "No drafts to schedule.");
    load();
  }
  const edit = (k: keyof Item) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => draft && setDraft({ ...draft, [k]: e.target.value });
  const editable = draft && ["NEW", "DRAFTED", "SCHEDULED", "BOUNCED"].includes(draft.status);

  return (
    <div>
      <h1 className="mb-6 text-4xl font-medium">Messages</h1>
      <div className="mb-4 flex gap-2" role="tablist">
        {TABS.map(([label, st], i) => (
          <button key={label} role="tab" aria-selected={tab === i} onClick={() => { setTab(i); setSelId(null); }} className={`btn btn-sm ${tab === i ? "bg-royal text-white" : "bg-white text-ink"}`}>
            {label} <span className="opacity-60">{items.filter((x) => st.includes(x.status)).length}</span>
          </button>
        ))}
      </div>
      {tab === 0 && list.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-3"><button className="btn-primary btn-sm" disabled={busy} onClick={batch}>Schedule all as daily batch</button><span className="muted">Spreads sends over business days, up to your daily limit.</span></div>}
      {note && !draft && <p role="status" className="mb-4 text-sm text-royal-dark">{note}</p>}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <ul className="card max-h-[70vh] overflow-y-auto">
          {list.map((i) => (
            <li key={i.id}>
              <button onClick={() => setSelId(i.id)} className={`block w-full border-b border-periwinkle-100 p-4 text-left hover:bg-periwinkle-50 ${selId === i.id ? "bg-periwinkle-100" : ""}`}>
                <span className="flex items-center justify-between gap-2"><span className="font-medium">{i.person.name}</span><StatusChip status={i.status} /></span>
                <span className="muted block truncate">{i.subject || "No draft yet"}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="p-6 text-center text-sm text-ink/60">{tab === 0 ? "No drafts yet. Pick people on the People page and choose Generate drafts." : "Nothing here yet."}</li>}
        </ul>

        {draft ? (
          <section className="card space-y-4 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl">{draft.person.name}</h2><span className="muted">{draft.person.role} at {draft.person.firm}</span>
            </div>
            {draft.status === "BOUNCED" && (
              <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
                <p className="font-medium">Delivery failed: {draft.bounceReason}</p>
                <p className="mt-1">{draft.retryAt ? `Kindred will retry on the next weekday (${new Date(draft.retryAt).toLocaleString()}).` : "Automatic retries are used up."} Or send to a different address now:</p>
                <div className="mt-3 flex gap-2"><input className="input" aria-label="Alternate email" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="alternate@email.com" /><button className="btn-primary btn-sm shrink-0" disabled={busy} onClick={() => act("switch_email", { toEmail: alt })}>Switch and resend</button></div>
              </div>
            )}
            <div><label className="label" htmlFor="to">To</label><input id="to" className="input" disabled={!editable} value={draft.toEmail} onChange={edit("toEmail")} /></div>
            <div><label className="label" htmlFor="sub">Subject</label><input id="sub" className="input" disabled={!editable} value={draft.subject} onChange={edit("subject")} /></div>
            <div><label className="label" htmlFor="body">Email</label><textarea id="body" rows={10} className="input leading-relaxed" disabled={!editable} value={draft.body} onChange={edit("body")} /></div>
            <div><label className="label" htmlFor="sig">Sign-off</label><textarea id="sig" rows={2} className="input" disabled={!editable} value={draft.signature} onChange={edit("signature")} /></div>

            {editable && (
              <div className="flex flex-wrap items-center gap-3 border-t border-periwinkle-200 pt-4">
                <button className="btn-ghost" disabled={busy} onClick={() => act("save")}>Save</button>
                <button className="btn-ghost" onClick={copyEmail}>Copy email</button>
                <button className="btn-ghost" disabled={busy} onClick={() => act("test_copy")}>Email me a copy</button>
                <button className="btn-primary" disabled={busy} onClick={() => confirm(`Send this email to ${draft.person.name} now?`) && act("send_now")}>Send now</button>
                <span className="mx-1 hidden h-6 w-px bg-periwinkle-300 sm:block" />
                <input type="datetime-local" aria-label="Schedule time" className="input w-auto" value={when} onChange={(e) => setWhen(e.target.value)} />
                <button className="btn-ghost" disabled={busy || !when} onClick={() => act("schedule", { scheduledAt: new Date(when).toISOString() })}>Schedule send</button>
                {draft.status === "SCHEDULED" && <button className="btn-ghost" onClick={() => act("unschedule")}>Back to drafts</button>}
              </div>
            )}
            {!editable && <div><button className="btn-ghost btn-sm" onClick={copyEmail}>Copy email</button>{draft.sentVia && <span className="muted ml-3">Sent from {({ google: "your Gmail", microsoft: "your Outlook", smtp: "Kindred" } as Record<string, string>)[draft.sentVia]}</span>}</div>}
            {draft.scheduledAt && draft.status === "SCHEDULED" && <p className="muted">Sends {new Date(draft.scheduledAt).toLocaleString()} (business hours only).</p>}
            {note && <p role="status" className="text-sm text-royal-dark">{note}</p>}
          </section>
        ) : <div className="card grid place-items-center p-12 text-ink/60">Select a message to review it.</div>}
      </div>
    </div>
  );
}
