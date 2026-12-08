"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Tour from "@/components/Tour";
import CostCalculator from "@/components/CostCalculator";
import ScoreBadge from "@/components/ScoreBadge";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { explainStartup } from "@/lib/startupScore";

interface Cand { email: string; status: string; reason: string }
interface Founder { id: string; name: string; title: string; email: string | null; emailStatus: string; emailCandidates: string; personId: string | null; education: string[]; met: boolean }
interface Startup { id: string; name: string; website: string; sector: string; stage: string; hq: string; founded: number; engLed: boolean; oneLiner: string; whyFit: string; tags: string[]; score: number; mine: boolean; founders: Founder[] }

const TONE: Record<string, string> = { VERIFIED: "bg-emerald-100 text-emerald-800", LIKELY: "bg-sky-100 text-sky-800", RISKY: "bg-amber-100 text-amber-800", INVALID: "bg-red-100 text-red-700", UNKNOWN: "bg-periwinkle-100 text-royal-dark" };
const STAGES = ["Seed", "Series A-B", "Series C+", "Public/Profitable"];
const TOUR = {
  intro: { title: "Welcome to Startups", body: "A short tour of the Indian startup pool: the Fit Score, how founder emails are found and checked, and what that costs." },
  steps: [
    { target: "filters", title: "Filter the pool", body: "Narrow by sector, stage, city or minimum Fit Score. You can also add your own startups and founders, and they join the pool you get recommendations from." },
    { target: "fit", title: "Transparent Fit Score", body: "Each startup is scored out of 100: engineering-led product (30), a stage where you can own real work (up to 25), a hard problem domain (20), founded 2012 or later (10), India-based (15). “Why this score?” shows every point." },
    { target: "email", title: "Email statuses", body: "Verified: the mailbox answered and the domain isn't catch-all. Likely: the domain accepts mail and this is the most common pattern, but the mailbox itself wasn't confirmed. Risky: the domain accepts every address. Unknown: couldn't be checked. Invalid: the domain can't receive mail." },
    { target: "cost", title: "Cost per 1,000 founders", body: "Open the panel to see what each approach costs, in USD and INR. Every number is an editable assumption. The free checks used by default cost nothing." },
    { title: "Then review and test-send", body: "Open a founder's profile from here, generate a draft in Messages, then test-send it. In safe test mode the email goes only to you, never to a founder." },
  ],
};
const emptyForm = { name: "", domain: "", sector: "", stage: "Seed", hq: "", founded: String(new Date().getFullYear()), oneLiner: "", whyFit: "", tags: "", engLed: true, founders: "" };

export default function Startups() {
  const [list, setList] = useState<Startup[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [f, setF] = useState({ q: "", sector: "", stage: "", city: "", minFit: 0, eng: false });
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formErr, setFormErr] = useState("");
  const load = async () => setList((await (await fetch("/api/startups")).json()).startups);
  useEffect(() => { load(); }, []);

  const sectors = useMemo(() => Array.from(new Set(list.map((s) => s.sector))).sort(), [list]);
  const cities = useMemo(() => Array.from(new Set(list.map((s) => s.hq.split(",")[0]))).sort(), [list]);
  const shown = list.filter((s) => (!f.q || `${s.name} ${s.oneLiner} ${s.tags.join(" ")} ${s.founders.map((x) => x.name).join(" ")}`.toLowerCase().includes(f.q.toLowerCase())) && (!f.sector || s.sector === f.sector) && (!f.stage || s.stage === f.stage) && (!f.city || s.hq.startsWith(f.city)) && s.score >= f.minFit && (!f.eng || s.engLed));
  const founderCount = shown.reduce((n, s) => n + s.founders.length, 0);

  async function find(id: string) {
    setBusy(id); setNote("");
    const r = await fetch(`/api/founders/${id}/email`, { method: "POST" });
    setBusy(null);
    if (!r.ok) setNote((await r.json()).error ?? "Lookup failed.");
    load();
  }
  async function addStartup(e: React.FormEvent) {
    e.preventDefault(); setFormErr("");
    const founders = form.founders.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [name, title, education, past] = l.split("|").map((x) => x.trim()); return { name, title, education: (education ?? "").replace(/;/g, ","), past: (past ?? "").replace(/;/g, ",") }; });
    const r = await fetch("/api/startups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, founded: Number(form.founded), founders }) });
    const d = await r.json();
    if (!r.ok) return setFormErr(d.error);
    setForm(emptyForm); setAdding(false); setNote("Startup added. It's now part of your ranked pool on the People page."); load();
  }

  return (
    <div>
      <PageHeader eyebrow="Pool" title="Startups" description={<>A curated pool of Indian startups and their founders, scored for how good a place they are to work. <Link href="/people" className="text-royal">See your ranked people</Link></>}
        actions={<><Tour id="startups" intro={TOUR.intro} steps={TOUR.steps} /><button className="btn-primary btn-sm" onClick={() => setAdding(!adding)}>{adding ? "Close form" : "Add startup"}</button></>} />

      <details data-tour="cost" className="card mt-1 p-5"><summary className="cursor-pointer font-serif text-xl focus-visible:outline-royal">Cost per 1,000 founders</summary><div className="mt-4"><CostCalculator /></div></details>

      {adding && (
        <form onSubmit={addStartup} className="card mt-5 space-y-4 p-6">
          <h2 className="text-2xl">Add a startup</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label" htmlFor="a-n">Name</label><input id="a-n" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="a-d">Domain</label><input id="a-d" required className="input" placeholder="example.com" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} /></div>
            <div><label className="label" htmlFor="a-s">Sector</label><input id="a-s" list="sectors" className="input" placeholder="Fintech, AI, Edtech…" value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} /><datalist id="sectors">{sectors.map((s) => <option key={s} value={s} />)}</datalist></div>
            <div><label className="label" htmlFor="a-st">Stage</label><select id="a-st" className="input" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="label" htmlFor="a-h">HQ</label><input id="a-h" className="input" placeholder="Bengaluru, India" value={form.hq} onChange={(e) => setForm({ ...form, hq: e.target.value })} /></div>
            <div><label className="label" htmlFor="a-f">Founded</label><input id="a-f" type="number" className="input" value={form.founded} onChange={(e) => setForm({ ...form, founded: e.target.value })} /></div>
          </div>
          <div><label className="label" htmlFor="a-o">What they build (one line)</label><input id="a-o" className="input" maxLength={160} value={form.oneLiner} onChange={(e) => setForm({ ...form, oneLiner: e.target.value })} /></div>
          <div><label className="label" htmlFor="a-w">Why you'd want to work there</label><input id="a-w" className="input" maxLength={300} value={form.whyFit} onChange={(e) => setForm({ ...form, whyFit: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div><label className="label" htmlFor="a-t">Topic tags (comma separated, used for matching)</label><input id="a-t" className="input" placeholder="fintech, apis, ai, open source" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></div>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={form.engLed} onChange={(e) => setForm({ ...form, engLed: e.target.checked })} />Engineering-led</label>
          </div>
          <div><label className="label" htmlFor="a-fo">Founders, one per line: Name | Title | Education | Past companies</label>
            <textarea id="a-fo" rows={3} required className="input font-mono text-xs" placeholder={"Asha Rao | Co-founder | IIT Madras | Zoho; Flipkart\nRavi Iyer | CTO"} value={form.founders} onChange={(e) => setForm({ ...form, founders: e.target.value })} />
            <p className="muted mt-1">Separate several schools or companies with “;”. Only add what is publicly known.</p></div>
          {formErr && <p role="alert" className="notice border-red-200 bg-red-50 text-red-800">{formErr}</p>}
          <button className="btn-primary">Save startup</button>
        </form>
      )}

      <div data-tour="filters" className="card mt-5 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[12rem] flex-1"><label className="label" htmlFor="f-q">Search</label><input id="f-q" className="input" placeholder="Name, topic, founder" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <div><label className="label" htmlFor="f-s">Sector</label><select id="f-s" className="input" value={f.sector} onChange={(e) => setF({ ...f, sector: e.target.value })}><option value="">All</option>{sectors.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="f-st">Stage</label><select id="f-st" className="input" value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value })}><option value="">All</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="f-c">City</label><select id="f-c" className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}><option value="">All</option>{cities.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="f-m">Min Fit {f.minFit}</label><input id="f-m" type="range" min={0} max={100} step={5} value={f.minFit} onChange={(e) => setF({ ...f, minFit: Number(e.target.value) })} /></div>
        <label className="flex items-center gap-2 pb-2.5 text-sm"><input type="checkbox" checked={f.eng} onChange={(e) => setF({ ...f, eng: e.target.checked })} />Engineering-led</label>
        <button className="btn-ghost btn-sm mb-1" onClick={() => setF({ q: "", sector: "", stage: "", city: "", minFit: 0, eng: false })}>Clear</button>
      </div>
      <p className="muted mt-3">{shown.length} startups · {founderCount} founders</p>
      {note && <p role="status" className="notice mt-3 border-periwinkle-300 bg-white text-royal-dark">{note}</p>}

      <div className="mt-4 space-y-4">
        {shown.map((s, si) => (
          <article key={s.id} className="card lift cv-auto p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl"><a href={s.website} target="_blank" rel="noreferrer" className="rounded hover:text-royal">{s.name}</a>{s.mine && <span className="chip ml-3 align-middle">Added by you</span>}</h2>
              <span data-tour={si === 0 ? "fit" : undefined}><ScoreBadge value={s.score} label="Fit" /></span>
            </div>
            <p className="mt-1.5 text-ink/75">{s.oneLiner}</p>
            <p className="muted mt-1">{s.sector} · {s.stage} · {s.hq} · est. {s.founded}</p>
            {s.whyFit && <p className="mt-2 text-sm"><span className="font-medium">Why it's a fit: </span>{s.whyFit}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5">{s.tags.map((t) => <span key={t} className="chip">{t}</span>)}</div>
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer font-medium text-royal">Why this score?</summary>
              <ul className="mt-2 space-y-1">{explainStartup(s).map((p) => <li key={p.label} className="flex justify-between gap-3"><span>{p.label}</span><span className={p.points ? "font-medium" : "text-ink/40"}>{p.points} / {p.max}</span></li>)}</ul>
            </details>
            <ul className="mt-4 divide-y divide-periwinkle-100">
              {s.founders.map((fo, fi) => {
                const stored = (() => { try { return JSON.parse(fo.emailCandidates); } catch { return []; } })();
                const cands: Cand[] = Array.isArray(stored) ? stored : stored.candidates ?? [];
                const checks = Array.isArray(stored) ? null : stored.checks;
                return (
                  <li key={fo.id} className="py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="min-w-[10rem] font-medium">{fo.personId ? <Link href={`/people?open=${fo.personId}`} className="hover:text-royal">{fo.name}</Link> : fo.name}{fo.met && <span className="chip ml-2">Already met</span>}<span className="muted block font-normal">{fo.title}{fo.education.length ? ` · ${fo.education.join(", ")}` : ""}</span></span>
                      <span className="min-w-[14rem] flex-1 text-ink/70">{fo.email ?? "No email checked yet"}</span>
                      <span data-tour={si === 0 && fi === 0 ? "email" : undefined} className={`badge ${TONE[fo.emailStatus]}`}>{fo.emailStatus[0] + fo.emailStatus.slice(1).toLowerCase()}</span>
                      <button className="btn-ghost btn-sm" disabled={busy === fo.id} onClick={() => find(fo.id)}>{busy === fo.id ? "Checking…" : fo.email ? "Re-check" : "Find email"}</button>
                    </div>
                    {cands.length > 0 && (
                      <details className="mt-2 text-xs text-ink/70"><summary className="cursor-pointer text-royal">How this was checked</summary>
                        {checks && <p className="mt-1">Mode: {checks.mode} · mail host: {checks.mxHost ?? "none"} ({checks.provider}){checks.catchAll !== null ? ` · catch-all: ${checks.catchAll ? "yes" : "no"}` : ""}. {checks.note}</p>}
                        <ul className="mt-1 space-y-0.5">{cands.map((c) => <li key={c.email}><span className="font-mono">{c.email}</span> · {c.status.toLowerCase()} · {c.reason}</li>)}</ul>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
            {s.mine && <div className="mt-3 flex gap-3 border-t border-periwinkle-100 pt-3"><button className="rounded text-sm text-red-600 hover:underline" onClick={async () => { if (confirm(`Delete ${s.name} and its founders?`)) { await fetch(`/api/startups/${s.id}`, { method: "DELETE" }); load(); } }}>Delete startup</button></div>}
          </article>
        ))}
        {!shown.length && <div className="card"><EmptyState title="No startups match these filters" body="Try lowering the minimum Fit or clearing a filter." /></div>}
      </div>
    </div>
  );
}
