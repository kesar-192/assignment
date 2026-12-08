"use client";
import { useCallback, useEffect, useState } from "react";
import StatusChip from "@/components/StatusChip";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";

interface Item {
  id: string; status: string; subject: string; body: string; signature: string; toEmail: string; scheduledAt: string | null;
  bounceReason: string | null; bounceCount: number; retryAt: string | null; sentVia: string | null;
  person: { name: string; role: string; firm: string; email: string; altEmail: string | null };
}
const TABS: [string, string[]][] = [["Drafts", ["NEW", "DRAFTED"]], ["Scheduled", ["SCHEDULED"]], ["Sent", ["SENT", "FOLLOWUP_ACTIVE", "REPLIED", "BOOKED", "COMPLETED"]], ["Bounced", ["BOUNCED"]], ["Test outbox", []]];
interface Log { id: string; kind: string; subject: string; body: string; toEmail: string; intendedTo: string; redirected: boolean; ok: boolean; error: string | null; createdAt: string; outreach: { person: { name: string; firm: string } } }

export default function Messages() {
  const [items, setItems] = useState<Item[]>([]);
  const [tab, setTab] = useState(0);
  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Item | null>(null);
  const [when, setWhen] = useState("");
  const [alt, setAlt] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState("test");
  const [testTo, setTestTo] = useState("");
  const [logs, setLogs] = useState<Log[]>([]);
  useEffect(() => { fetch("/api/account").then((r) => r.json()).then((d) => { setMode(d.user?.sendMode ?? "test"); setTestTo(d.user?.testEmail || d.user?.email || ""); }); }, []);
  useEffect(() => { if (tab === 4) fetch("/api/outbox").then((r) => r.json()).then((d) => setLogs(d.items ?? [])); }, [tab, items]);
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
      ? ({ save: "Draft saved.", test_copy: "Preview sent to your inbox.", send_now: mode === "test" ? "Test copy delivered to you. Check the Test outbox." : "Sent.", schedule: d.snapped ? "Moved to the next business-hours slot and scheduled." : "Scheduled.", switch_email: "Sent to the alternate address.", unschedule: "Moved back to drafts." } as Record<string, string>)[action] ?? "Done."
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
      <PageHeader eyebrow="Outreach" title="Messages" description="Review each draft, edit it freely, then test-send it to yourself." />
      {mode === "test" ? (
        <p role="note" className="notice mb-5 border-amber-200 bg-amber-50 text-amber-900"><b>Safe test mode.</b> Every send is delivered to <b>{testTo || "your account email"}</b>, never to a founder. Each copy is labelled with who it was written for. Change the test address under Account.</p>
      ) : (
        <p role="note" className="notice mb-5 border-red-200 bg-red-50 text-red-900"><b>Live mode.</b> Emails go to real addresses, except the sample founders, which are always redirected to you.</p>
      )}
      <div className="mb-5 flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Message folders">
        {TABS.map(([label, st], i) => (
          <button key={label} role="tab" aria-selected={tab === i} onClick={() => { setTab(i); setSelId(null); }} className={`btn btn-sm ${tab === i ? "bg-royal text-white" : "border border-periwinkle-300 bg-white text-ink"}`}>
            {label}{st.length > 0 && <span className="tab-count">{items.filter((x) => st.includes(x.status)).length}</span>}
          </button>
        ))}
      </div>
      {tab === 0 && list.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-3"><button className="btn-primary btn-sm" disabled={busy} onClick={batch}>Schedule all as daily batch</button><span className="muted">Spreads sends over business days, up to your daily limit.</span></div>}
      {note && !draft && <p role="status" className="notice mb-4 border-periwinkle-300 bg-white text-royal-dark">{note}</p>}
      {tab === 4 && (
        <section className="card divide-y divide-periwinkle-100" aria-label="Test outbox">
          <p className="muted p-4">Everything Kindred produced: who it was written for, and where it was actually delivered.</p>
          {logs.map((l) => (
            <details key={l.id} className="p-4 text-sm">
              <summary className="cursor-pointer"><span className="font-medium">{l.outreach.person.name}</span> · {l.kind.toLowerCase().replace("_", " ")} · {new Date(l.createdAt).toLocaleString()} <span className={`chip ml-2 ${l.ok ? "" : "!bg-red-100 !text-red-700"}`}>{l.ok ? (l.redirected ? "test copy to you" : "sent") : "failed"}</span></summary>
              <p className="muted mt-2">Written for: {l.intendedTo || "no address yet"} · delivered to: {l.toEmail || "nobody"}{l.error ? ` · ${l.error}` : ""}</p>
              <p className="mt-2 font-medium">{l.subject}</p><pre className="mt-1 whitespace-pre-wrap font-sans text-ink/80">{l.body}</pre>
            </details>
          ))}
          {!logs.length && <p className="p-10 text-center text-ink/60">Nothing sent yet.</p>}
        </section>
      )}
      <div className={`grid gap-6 lg:grid-cols-[320px_1fr] ${tab === 4 ? "hidden" : ""}`}>
        <ul className="card max-h-[70vh] overflow-y-auto">
          {list.map((i) => (
            <li key={i.id}>
              <button onClick={() => setSelId(i.id)} aria-current={selId === i.id ? "true" : undefined} className={`block w-full border-b border-periwinkle-100 p-4 text-left hover:bg-periwinkle-50 ${selId === i.id ? "bg-periwinkle-100 shadow-[inset_3px_0_0_#2142E0]" : ""}`}>
                <span className="flex items-center justify-between gap-2"><span className="font-medium">{i.person.name}</span><StatusChip status={i.status} mode={mode} /></span>
                <span className="muted block truncate">{i.subject || "No draft yet"}</span>
              </button>
            </li>
          ))}
          {!list.length && <li><EmptyState title={tab === 0 ? "No drafts yet" : "Nothing here yet"} body={tab === 0 ? "Pick people on the People page and choose Generate drafts." : undefined} /></li>}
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
                <button className="btn-ghost" disabled={busy} onClick={() => act("test_copy")}>Email me a preview</button>
                <button className="btn-primary" disabled={busy} onClick={() => (mode === "test" || confirm(`Send this email to ${draft.person.name} now?`)) && act("send_now")}>{mode === "test" ? "Send test to me" : "Send now"}</button>
                <span className="mx-1 hidden h-6 w-px bg-periwinkle-300 sm:block" />
                <input type="datetime-local" aria-label="Schedule time" className="input w-auto" value={when} onChange={(e) => setWhen(e.target.value)} />
                <button className="btn-ghost" disabled={busy || !when} onClick={() => act("schedule", { scheduledAt: new Date(when).toISOString() })}>Schedule send</button>
                {draft.status === "SCHEDULED" && <button className="btn-ghost" onClick={() => act("unschedule")}>Back to drafts</button>}
              </div>
            )}
            {!editable && <div><button className="btn-ghost btn-sm" onClick={copyEmail}>Copy email</button>{draft.sentVia && <span className="muted ml-3">Sent from {({ google: "your Gmail", microsoft: "your Outlook", smtp: "Kindred" } as Record<string, string>)[draft.sentVia]}</span>}</div>}
            {draft.scheduledAt && draft.status === "SCHEDULED" && <p className="muted">Sends {new Date(draft.scheduledAt).toLocaleString()} (business hours only).</p>}
            {note && <p role="status" className="text-sm font-medium text-royal-dark">{note}</p>}
          </section>
        ) : <div className="card"><EmptyState title="Select a message" body="Choose a draft on the left to review and edit it." /></div>}
      </div>
    </div>
  );
}
