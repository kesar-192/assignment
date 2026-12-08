"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import PersonDrawer from "@/components/PersonDrawer";
import StatusChip from "@/components/StatusChip";
import ScoreRing from "@/components/ScoreRing";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import Tour from "@/components/Tour";

interface Reason { type: string; text: string; points: number; genuine: boolean }
interface Row { id: string; rank: number; name: string; role: string; firm: string; sector: string; stage: string; hq: string; fit: number; score: number; reasons: Reason[]; emailStatus: string; completed: boolean; status: string | null }

const TOUR = {
  intro: { title: "Welcome to People", body: "This is your ranked list of founders. A quick tour of how the ranking works and how drafts are reviewed and test-sent." },
  steps: [
    { target: "table", title: "Ranked against your background", body: "Your résumé facts and your targets (sectors, cities, stages) are compared with each founder and their startup. Shared school, shared employer, interests, skills, location and stage all add points, out of 100." },
    { target: "reason", title: "The reason, in plain words", body: "Each row says why that person is relevant to you. Click a row for the full profile and every point. Only real overlaps are used as the hook in the email we draft." },
    { target: "status", title: "Tracker status", body: "Drafted, Test sent, Replied, Follow-up and the rest appear here and on the Pipeline page. People you already met (Past chats) are marked Closed and never drafted to." },
    { title: "Safe test mode", body: "Generate drafts, edit them in Messages, then press the test-send button. In test mode the email goes only to your own address, never to a founder." },
  ],
};

export default function People() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [stage, setStage] = useState("");
  const [limit, setLimit] = useState(25);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mode, setMode] = useState("test");

  useEffect(() => {
    fetch("/api/people").then((r) => r.json()).then((d) => setRows(d.people ?? []));
    fetch("/api/account").then((r) => r.json()).then((d) => setMode(d.user?.sendMode ?? "test"));
    const o = new URLSearchParams(window.location.search).get("open");
    if (o) setOpen(o);
  }, []);

  const sectors = useMemo(() => Array.from(new Set(rows.map((r) => r.sector))).sort(), [rows]);
  const shown = rows.filter((r) => (!q || `${r.name} ${r.firm} ${r.role} ${r.sector}`.toLowerCase().includes(q.toLowerCase())) && (!sector || r.sector === sector) && (!stage || r.stage === stage));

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
      <PageHeader eyebrow="Recommendations" title="People" description={`${rows.length} founders ranked for you. Select some to draft emails.`} actions={<Tour id="people" intro={TOUR.intro} steps={TOUR.steps} />} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input data-tour="search" className="input max-w-xs" aria-label="Search founders" placeholder="Search name, company, role" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Sector" className="input w-auto" value={sector} onChange={(e) => setSector(e.target.value)}><option value="">All sectors</option>{sectors.map((s) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Stage" className="input w-auto" value={stage} onChange={(e) => setStage(e.target.value)}><option value="">All stages</option>{["Seed", "Series A-B", "Series C+", "Public/Profitable"].map((s) => <option key={s}>{s}</option>)}</select>
      </div>

      <div data-tour="table" className="card overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-periwinkle-200 bg-periwinkle-50/60">
            <tr><th className="table-th w-10"><span className="sr-only">Select</span></th><th className="table-th w-14">Rank</th><th className="table-th">Founder</th><th className="table-th">Company</th><th className="table-th w-24">Match</th><th className="table-th">Why relevant</th><th data-tour="status" className="table-th">Status</th></tr>
          </thead>
          <tbody>
            {shown.slice(0, limit).map((p, idx) => (
              <tr key={p.id} className="row-hover cursor-pointer border-b border-periwinkle-100 align-top last:border-0" onClick={() => setOpen(p.id)}>
                <td className="p-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${p.name}`} disabled={p.completed} checked={sel.has(p.id)} onChange={() => toggle(p.id)} /></td>
                <td className="p-3 tabular-nums text-ink/40">{p.rank}</td>
                <td className="p-3"><button className="rounded text-left font-medium hover:text-royal" onClick={(e) => { e.stopPropagation(); setOpen(p.id); }}>{p.name}</button><span className="muted block">{p.role}</span></td>
                <td className="p-3">{p.firm}<span className="muted block">{p.sector} · {p.hq.split(",")[0]}</span></td>
                <td className="p-3"><ScoreRing value={p.score} /></td>
                <td data-tour={idx === 0 ? "reason" : undefined} className="max-w-sm p-3 text-ink/80">{p.reasons[0]?.text ?? "No overlap with your profile yet. Add skills, interests or targets."}{p.reasons.length > 1 && <span className="muted block">+{p.reasons.length - 1} more reason{p.reasons.length > 2 ? "s" : ""}</span>}</td>
                <td className="p-3">{p.status ? <StatusChip status={p.status} mode={mode} /> : <span className="muted">–</span>}</td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={7} className="p-0"><EmptyState title="No one matches those filters" body="Try clearing the search or a filter." /></td></tr>}
          </tbody>
        </table>
      </div>
      {limit < shown.length && <button className="btn-ghost mx-auto mt-4 flex" onClick={() => setLimit(limit + 25)}>Show more</button>}

      {sel.size > 0 && (
        <div className="toast-in fixed inset-x-0 bottom-6 z-30 mx-auto flex w-fit items-center gap-4 rounded-full bg-ink px-6 py-3 text-white shadow-2xl">
          <span className="text-sm tabular-nums">{sel.size} selected</span>
          <button className="btn-primary btn-sm" disabled={busy} onClick={() => generate(Array.from(sel))}>{busy ? "Generating…" : "Generate drafts"}</button>
        </div>
      )}
      {err && <p role="alert" className="notice mt-4 border-red-200 bg-red-50 text-red-800">{err}</p>}
      {open && <PersonDrawer id={open} mode={mode} onClose={() => setOpen(null)} onGenerate={(id) => generate([id])} />}
    </div>
  );
}
