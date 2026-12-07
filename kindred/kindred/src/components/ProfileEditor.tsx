"use client";
import { useCallback, useEffect, useState } from "react";
import { FACT_LABELS } from "@/lib/constants";

interface Fact { id: string; type: string; value: string; source: string }
interface Bg { name: string; hometownCity: string; hometownCountry: string; highSchool: string; nationality: string; interests: string }

/** Resume upload + background answers + editable "Profile Facts" cards. Used by /onboarding and /settings/profile. */
export default function ProfileEditor({ onSaved, saveLabel }: { onSaved?: () => void; saveLabel: string }) {
  const [facts, setFacts] = useState<Fact[]>([]);
  const [bg, setBg] = useState<Bg>({ name: "", hometownCity: "", hometownCountry: "", highSchool: "", nationality: "", interests: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState({ type: "INTEREST", value: "" });

  const load = useCallback(async () => {
    const d = await (await fetch("/api/profile")).json();
    setFacts(d.facts);
    const pick = (t: string) => d.facts.filter((f: Fact) => f.type === t && f.source === "manual");
    const [city, ...rest] = (pick("HOMETOWN")[0]?.value ?? "").split(",");
    setBg({
      name: d.user.name ?? "", hometownCity: city?.trim() ?? "", hometownCountry: rest.join(",").trim(),
      highSchool: pick("HIGH_SCHOOL")[0]?.value ?? "", nationality: pick("NATIONALITY")[0]?.value ?? "",
      interests: pick("INTEREST").map((f: Fact) => f.value).join(", "),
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
      <section className="card p-6">
        <h2 className="text-2xl">1. Upload your resume</h2>
        <p className="muted mt-1">PDF only. We read education, past companies, roles and skills.</p>
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-periwinkle-300 bg-periwinkle-50 px-4 py-8 text-center hover:border-royal">
          <span className="font-medium">Choose a PDF</span>
          <span className="muted">or drop it here</span>
          <input type="file" accept="application/pdf" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        {msg && <p role="status" className="mt-3 text-sm text-royal-dark">{msg}</p>}
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-2xl">2. Where you're from and what you do</h2>
        <div><label className="label" htmlFor="nm">Your name</label><input id="nm" className="input" value={bg.name} onChange={set("name")} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="hc">Hometown city</label><input id="hc" className="input" placeholder="Delhi" value={bg.hometownCity} onChange={set("hometownCity")} /></div>
          <div><label className="label" htmlFor="hco">Country</label><input id="hco" className="input" placeholder="India" value={bg.hometownCountry} onChange={set("hometownCountry")} /></div>
          <div><label className="label" htmlFor="hs">High school</label><input id="hs" className="input" placeholder="Any school, anywhere" value={bg.highSchool} onChange={set("highSchool")} /></div>
          <div><label className="label" htmlFor="na">Nationality</label><input id="na" className="input" placeholder="Indian" value={bg.nationality} onChange={set("nationality")} /></div>
        </div>
        <div><label className="label" htmlFor="in">Extracurriculars and interests (comma separated)</label><textarea id="in" rows={2} className="input" placeholder="Cricket, hackathons, photography" value={bg.interests} onChange={set("interests")} /></div>
      </section>

      <section className="card p-6">
        <h2 className="text-2xl">What Kindred read</h2>
        <p className="muted mt-1">These facts drive your rankings. Edit or delete any of them.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {facts.filter((f) => f.type !== "GROUP").map((f) => (
            <div key={f.id} className="rounded-xl border border-periwinkle-200 p-3">
              <p className="text-xs text-ink/50">{FACT_LABELS[f.type] ?? f.type}</p>
              <input aria-label={`${FACT_LABELS[f.type]} value`} className="mt-1 w-full bg-transparent text-sm font-medium focus:outline-none focus:ring-2 focus:ring-royal/30" defaultValue={f.value} onBlur={(e) => e.target.value !== f.value && patch(f.id, e.target.value)} />
              <button className="mt-1 text-xs text-red-600 hover:underline" onClick={() => del(f.id)}>Delete</button>
            </div>
          ))}
          {!facts.length && <p className="muted sm:col-span-2">Nothing yet. Upload a resume or fill in the answers above.</p>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <select aria-label="Fact type" className="input w-auto" value={adding.type} onChange={(e) => setAdding({ ...adding, type: e.target.value })}>{Object.entries(FACT_LABELS).filter(([k]) => k !== "GROUP").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input aria-label="New fact" className="input w-auto min-w-[12rem] flex-1" placeholder="Add a fact" value={adding.value} onChange={(e) => setAdding({ ...adding, value: e.target.value })} onKeyDown={(e) => e.key === "Enter" && add()} />
          <button className="btn-ghost" onClick={add}>Add</button>
        </div>
      </section>

      <button className="btn-primary" disabled={busy} onClick={save}>{saveLabel}</button>
    </div>
  );
}
