"use client";
import { useCallback, useEffect, useState } from "react";
import { FACT_LABELS } from "@/lib/constants";

interface Fact { id: string; type: string; value: string; source: string }
interface Bg { name: string; hometownCity: string; hometownCountry: string; highSchool: string; nationality: string; interests: string; targetSectors: string; targetCities: string; targetStages: string[] }
const STAGES = ["Seed", "Series A-B", "Series C+", "Public/Profitable"];

/** Resume upload + background answers + editable "Profile Facts" cards. Used by /onboarding and /settings/profile. */
export default function ProfileEditor({ onSaved, saveLabel }: { onSaved?: () => void; saveLabel: string }) {
  const [facts, setFacts] = useState<Fact[]>([]);
  const [bg, setBg] = useState<Bg>({ name: "", hometownCity: "", hometownCountry: "", highSchool: "", nationality: "", interests: "", targetSectors: "", targetCities: "", targetStages: [] });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState({ type: "INTEREST", value: "" });
  const [over, setOver] = useState(false);

  const load = useCallback(async () => {
    const d = await (await fetch("/api/profile")).json();
    setFacts(d.facts);
    const pick = (t: string) => d.facts.filter((f: Fact) => f.type === t && f.source === "manual");
    const [city, ...rest] = (pick("HOMETOWN")[0]?.value ?? "").split(",");
    setBg({
      name: d.user.name ?? "", hometownCity: city?.trim() ?? "", hometownCountry: rest.join(",").trim(),
      highSchool: pick("HIGH_SCHOOL")[0]?.value ?? "", nationality: pick("NATIONALITY")[0]?.value ?? "",
      interests: pick("INTEREST").map((f: Fact) => f.value).join(", "),
      targetSectors: pick("TARGET_SECTOR").map((f: Fact) => f.value).join(", "), targetCities: pick("TARGET_CITY").map((f: Fact) => f.value).join(", "), targetStages: pick("TARGET_STAGE").map((f: Fact) => f.value),
    });
  }, []);
  useEffect(() => { load(); }, [load]);

  async function upload(file: File) {
    setBusy(true); setMsg("Reading your resume…");
    const fd = new FormData(); fd.append("resume", file);
    const r = await fetch("/api/profile/resume", { method: "POST", body: fd });
    const d = await r.json();
    setMsg(r.ok ? `Found ${d.count} facts. Edit or remove anything that's wrong.` : d.error);
    setBusy(false); load();
  }

  async function save() {
    setBusy(true);
    await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...bg, onboarded: true }) });
    setBusy(false); setMsg("Saved."); await load(); onSaved?.();
  }

  const patch = async (id: string, value: string) => { await fetch(`/api/profile/facts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value }) }); };
  const del = async (id: string) => { await fetch(`/api/profile/facts/${id}`, { method: "DELETE" }); setFacts((f) => f.filter((x) => x.id !== id)); };
  const add = async () => {
    if (!adding.value.trim()) return;
    await fetch("/api/profile/facts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(adding) });
    setAdding({ ...adding, value: "" }); load();
  };
  const set = (k: keyof Bg) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setBg({ ...bg, [k]: e.target.value });

  return (
    <div className="space-y-6">
      <section className="card p-6 sm:p-7">
        <h2 className="flex items-center gap-3 text-2xl"><span className="step-num">1</span>Upload your resume</h2>
        <p className="muted mt-1">PDF, DOCX or TXT. Parsed locally on this server: no AI service or API key involved. We read education, past companies, roles, skills, and infer interests from what you wrote.</p>
        <label className="dropzone mt-4" data-over={over}
          onDragOver={(e) => { e.preventDefault(); if (!busy) setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f && !busy) upload(f); }}>
          <span className="font-medium">{busy ? "Reading…" : "Choose a file (PDF, DOCX, TXT)"}</span>
          <span className="muted">or drop it here</span>
          <input type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        {msg && <p role="status" className="mt-3 flex items-center gap-2 text-sm font-medium text-royal-dark">{busy && <span className="spinner" aria-hidden />}{msg}</p>}
      </section>

      <section className="card space-y-4 p-6 sm:p-7">
        <h2 className="flex items-center gap-3 text-2xl"><span className="step-num">2</span>About you</h2>
        <div><label className="label" htmlFor="nm">Your name</label><input id="nm" className="input" value={bg.name} onChange={set("name")} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="hc">Hometown city</label><input id="hc" className="input" placeholder="Delhi" value={bg.hometownCity} onChange={set("hometownCity")} /></div>
          <div><label className="label" htmlFor="hco">Country</label><input id="hco" className="input" placeholder="India" value={bg.hometownCountry} onChange={set("hometownCountry")} /></div>
          <div><label className="label" htmlFor="hs">High school</label><input id="hs" className="input" placeholder="Any school, anywhere" value={bg.highSchool} onChange={set("highSchool")} /></div>
          <div><label className="label" htmlFor="na">Nationality</label><input id="na" className="input" placeholder="Indian" value={bg.nationality} onChange={set("nationality")} /></div>
        </div>
        <div><label className="label" htmlFor="in">Interests (comma separated)</label><textarea id="in" rows={2} className="input" placeholder="Fintech, AI, open source, cricket" value={bg.interests} onChange={set("interests")} /></div>
      </section>

      <section className="card space-y-4 p-6 sm:p-7">
        <h2 className="flex items-center gap-3 text-2xl"><span className="step-num">3</span>What are you looking for?</h2>
        <p className="muted">Your target preferences weigh heavily in the ranking.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="ts">Sectors</label><input id="ts" className="input" placeholder="fintech, ai, dev tools, edtech" value={bg.targetSectors} onChange={set("targetSectors")} /></div>
          <div><label className="label" htmlFor="tc">Cities</label><input id="tc" className="input" placeholder="Bengaluru, Delhi, Mumbai" value={bg.targetCities} onChange={set("targetCities")} /></div>
        </div>
        <fieldset><legend className="label">Company stage</legend>
          <div className="flex flex-wrap gap-3">{STAGES.map((st) => <label key={st} className="flex cursor-pointer items-center gap-2 rounded-full border border-periwinkle-300 bg-white px-3.5 py-1.5 text-sm hover:border-royal/40"><input type="checkbox" checked={bg.targetStages.includes(st)} onChange={(e) => setBg({ ...bg, targetStages: e.target.checked ? [...bg.targetStages, st] : bg.targetStages.filter((x) => x !== st) })} />{st}</label>)}</div>
        </fieldset>
      </section>

      <section className="card p-6 sm:p-7">
        <h2 className="text-2xl">What Kindred read</h2>
        <p className="muted mt-1">These facts drive your rankings. Interests inferred from your résumé are shown too. Edit or delete anything that's wrong.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {facts.filter((f) => f.type !== "GROUP" && !f.type.startsWith("TARGET_")).map((f) => (
            <div key={f.id} className="fact">
              <p className="eyebrow">{FACT_LABELS[f.type] ?? f.type}</p>
              <input aria-label={`${FACT_LABELS[f.type]} value`} className="mt-1 w-full rounded bg-transparent text-sm font-medium focus:outline-none" defaultValue={f.value} onBlur={(e) => e.target.value !== f.value && patch(f.id, e.target.value)} />
              <button className="mt-1 rounded text-xs text-ink/50 hover:text-red-600" onClick={() => del(f.id)}>Delete</button>
            </div>
          ))}
          {!facts.length && <p className="empty sm:col-span-2">Nothing yet. Upload a resume or fill in the answers above.</p>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <select aria-label="Fact type" className="input w-auto" value={adding.type} onChange={(e) => setAdding({ ...adding, type: e.target.value })}>{Object.entries(FACT_LABELS).filter(([k]) => k !== "GROUP" && !k.startsWith("TARGET_")).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input aria-label="New fact" className="input w-auto min-w-[12rem] flex-1" placeholder="Add a fact" value={adding.value} onChange={(e) => setAdding({ ...adding, value: e.target.value })} onKeyDown={(e) => e.key === "Enter" && add()} />
          <button className="btn-ghost" onClick={add}>Add</button>
        </div>
      </section>

      <button className="btn-primary" disabled={busy} onClick={save}>{saveLabel}</button>
    </div>
  );
}
