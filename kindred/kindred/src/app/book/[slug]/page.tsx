"use client";
import { useEffect, useMemo, useState } from "react";
import Logo from "@/components/Logo";

export default function Book({ params }: { params: { slug: string } }) {
  const [d, setD] = useState<{ name: string; tz: string; slots: string[]; note?: string } | null>(null);
  const [bad, setBad] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [f, setF] = useState({ name: "", email: "", note: "" });
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");

  useEffect(() => { fetch(`/api/public/slots/${params.slug}`).then(async (r) => (r.ok ? setD(await r.json()) : setBad(true))); }, [params.slug]);
  const viewerTz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const byDay = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of d?.slots ?? []) { const k = new Date(s).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }); m.set(k, [...(m.get(k) ?? []), s]); }
    return Array.from(m.entries());
  }, [d]);

  async function send(e: React.FormEvent) {
    e.preventDefault(); setState("sending"); setErr("");
    const r = await fetch(`/api/public/request/${params.slug}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, slot: pick }) });
    if (r.ok) setState("done"); else { setErr((await r.json()).error ?? "Something went wrong."); setState("idle"); }
  }

  return (
    <div className="backdrop min-h-screen px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex justify-center"><Logo href="/" /></div>
        {bad ? <div className="card p-8 text-center">This booking page doesn't exist.</div> : !d ? <p className="muted text-center">Loading…</p> : state === "done" ? (
          <div className="card space-y-2 p-8 text-center"><h1 className="text-3xl font-medium">Request sent</h1><p className="text-ink/70">{d.name} will reply by email to confirm.</p></div>
        ) : (
          <div className="card space-y-6 p-8">
            <div><h1 className="text-3xl font-medium">Find a time with {d.name}</h1><p className="muted mt-1">A 30-minute chat. Times are shown in your time zone ({viewerTz}).</p></div>
            {d.slots.length === 0 && <p className="rounded-xl bg-periwinkle-50 p-4 text-sm">{d.note ?? "No open times right now. Reply to the email to suggest one."}</p>}
            <div className="space-y-4">
              {byDay.map(([day, slots]) => (
                <div key={day}><p className="mb-2 text-sm font-medium">{day}</p>
                  <div className="flex flex-wrap gap-2">{slots.map((s) => (
                    <button key={s} aria-pressed={pick === s} onClick={() => setPick(s)} className={`btn btn-sm ${pick === s ? "bg-royal text-white" : "border border-periwinkle-300 bg-white"}`}>{new Date(s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</button>
                  ))}</div></div>
              ))}
            </div>
            {pick && (
              <form onSubmit={send} className="space-y-3 border-t border-periwinkle-200 pt-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="label" htmlFor="bn">Your name</label><input id="bn" required className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
                  <div><label className="label" htmlFor="be">Your email</label><input id="be" type="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
                </div>
                <div><label className="label" htmlFor="bt">Note (optional)</label><textarea id="bt" rows={2} maxLength={500} className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
                {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
                <button className="btn-primary" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Request this time"}</button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
