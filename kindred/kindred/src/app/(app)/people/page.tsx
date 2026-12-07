"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PersonDrawer from "@/components/PersonDrawer";
import StatusChip from "@/components/StatusChip";
import Tour from "@/components/Tour";

const TOUR = {
  intro: { title: "Welcome to People", body: "A two-minute tour of how Kindred ranks people for you, what the badges mean, and how drafts go out in daily batches." },
  steps: [
    { target: "table", title: "Ranked by what you share", body: "Every shared tie (school, high school, hometown, interest, past company, and any groups you opted into) earns points. Rarer ties earn more, so a small high school outranks a huge university. Click any row to see every match." },
    { target: "badge", title: "The top tie and +N", body: "The badge shows your strongest connection. +N counts the other ties you share. That same tie is what the AI mentions in your draft." },
    { target: "status", title: "Statuses and people you've met", body: "Completed means you already met them (from Past chats). Kindred never drafts or sends to those people, even if you add them from Startups later." },
    { title: "Drafts go out in daily batches", body: "Select people and choose Generate drafts, review them in Messages, then Schedule as daily batch. Kindred spreads sends across business days, capped by your daily limit in Account, instead of sending everything at once." },
  ],
};

interface Row { id: string; rank: number; name: string; role: string; firm: string; location: string; topLabel: string | null; extra: number; status: string | null; completed: boolean }

export default function People() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(25);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const t = setTimeout(() => fetch(`/api/people?q=${encodeURIComponent(q)}`).then((r) => r.json()).then((d) => { setRows(d.people); setTotal(d.total); }), 200);
    return () => clearTimeout(t);
  }, [q]);

  async function generate(ids: string[]) {
    setBusy(true); setErr("");
    const r = await fetch("/api/drafts/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ personIds: ids }) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(d.error);
    if (!d.results.some((x: { ok: boolean }) => x.ok)) return setErr("No drafts created: " + d.results.map((x: { reason?: string }) => x.reason).join(", "));
    router.push("/messages");
  }
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl font-medium">People</h1><p className="muted mt-1">{total} ranked for you. Select contacts to draft emails.</p></div>
        <div className="flex flex-wrap items-center gap-3"><Tour id="people" intro={TOUR.intro} steps={TOUR.steps} /><input data-tour="search" className="input max-w-xs" aria-label="Search people" placeholder="Search name, firm, city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div data-tour="table" className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-periwinkle-200 text-ink/60">
            <tr><th className="w-10 p-3"><span className="sr-only">Select</span></th><th className="w-12 p-3">Rank</th><th className="p-3">Person</th><th className="p-3">Firm</th><th className="p-3">Location</th><th className="p-3">Connection</th><th data-tour="status" className="p-3">Status</th></tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((p, idx) => (
              <tr key={p.id} className="cursor-pointer border-b border-periwinkle-100 last:border-0 hover:bg-periwinkle-50" onClick={() => setOpen(p.id)}>
                <td className="p-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${p.name}`} disabled={p.completed} checked={sel.has(p.id)} onChange={() => toggle(p.id)} /></td>
                <td className="p-3 text-ink/50">{p.rank}</td>
                <td className="p-3"><button className="text-left font-medium hover:text-royal" onClick={(e) => { e.stopPropagation(); setOpen(p.id); }}>{p.name}</button><span className="muted block">{p.role}</span></td>
                <td className="p-3">{p.firm}</td>
                <td className="p-3 text-ink/70">{p.location}</td>
                <td className="p-3">{p.topLabel ? <><span data-tour={idx === 0 ? "badge" : undefined} className="chip">{p.topLabel}</span>{p.extra > 0 && <span className="ml-2 text-xs text-ink/50">+{p.extra}</span>}</> : <span className="muted">None</span>}</td>
                <td className="p-3">{p.status && <StatusChip status={p.status} />}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="p-8 text-center text-ink/60">No one matches that search.</td></tr>}
          </tbody>
        </table>
      </div>
      {limit < rows.length && <button className="btn-ghost mx-auto mt-4 flex" onClick={() => setLimit(limit + 25)}>Show more</button>}

      {sel.size > 0 && (
        <div className="fixed inset-x-0 bottom-6 z-30 mx-auto flex w-fit items-center gap-4 rounded-full bg-ink px-6 py-3 text-white shadow-2xl">
          <span className="text-sm">{sel.size} selected</span>
          <button className="btn-primary btn-sm" disabled={busy} onClick={() => generate(Array.from(sel))}>{busy ? "Generating…" : "Generate drafts"}</button>
        </div>
      )}
      {err && <p role="alert" className="mt-4 text-sm text-red-600">{err}</p>}
      {open && <PersonDrawer id={open} onClose={() => setOpen(null)} onGenerate={(id) => generate([id])} />}
    </div>
  );
}
