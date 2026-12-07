"use client";
import { useEffect, useState } from "react";
import StatusChip from "./StatusChip";

interface Detail {
  id: string; name: string; role: string; firm: string; location: string; bio: string; linkedinUrl: string;
  experience: { title: string; company: string; years: string }[]; education: { school: string; degree: string; years: string }[];
  matches: { label: string; weight: number }[]; outreach: { id: string; status: string } | null; completed: boolean;
}

export default function PersonDrawer({ id, onClose, onGenerate }: { id: string; onClose: () => void; onGenerate: (id: string) => void }) {
  const [d, setD] = useState<Detail | null>(null);
  useEffect(() => { setD(null); fetch(`/api/people/${id}`).then((r) => r.json()).then(setD); }, [id]);
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/30" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Contact details" className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button className="btn-ghost btn-sm float-right" onClick={onClose}>Close</button>
        {!d ? <p className="muted">Loading…</p> : (
          <>
            <h2 className="text-3xl">{d.name}</h2>
            <p className="mt-1 text-ink/70">{d.role} at {d.firm}</p>
            <p className="muted">{d.location}</p>
            <div className="mt-3 flex items-center gap-3">
              {d.outreach && <StatusChip status={d.completed ? "COMPLETED" : d.outreach.status} />}
              <a className="text-sm font-medium text-royal" href={d.linkedinUrl} target="_blank" rel="noreferrer">LinkedIn</a>
            </div>
            <h3 className="mt-6 text-xl">What you have in common</h3>
            <ul className="mt-2 flex flex-wrap gap-2">{d.matches.length ? d.matches.map((m) => <li key={m.label} className="chip">{m.label}</li>) : <li className="muted">No shared ties found yet.</li>}</ul>
            <h3 className="mt-6 text-xl">About</h3><p className="mt-1 text-sm text-ink/80">{d.bio}</p>
            <h3 className="mt-6 text-xl">Experience</h3>
            <ul className="mt-2 space-y-2 text-sm">{d.experience.map((e, i) => <li key={i}><span className="font-medium">{e.title}</span>, {e.company}<span className="muted block">{e.years}</span></li>)}</ul>
            <h3 className="mt-6 text-xl">Education</h3>
            <ul className="mt-2 space-y-2 text-sm">{d.education.map((e, i) => <li key={i}><span className="font-medium">{e.school}</span>, {e.degree}<span className="muted block">{e.years}</span></li>)}</ul>
            <button className="btn-primary mt-8 w-full" disabled={d.completed} onClick={() => onGenerate(d.id)}>{d.completed ? "Already contacted" : "Generate draft"}</button>
          </>
        )}
      </aside>
    </div>
  );
}
