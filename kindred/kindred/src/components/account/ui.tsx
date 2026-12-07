"use client";
import { useState } from "react";

export async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, data };
}

export function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-5">
      <div><h2 className="text-3xl font-medium">{title}</h2><p className="muted mt-1 max-w-2xl">{intro}</p></div>
      {children}
    </section>
  );
}

export function Card({ title, children, tone }: { title: string; children: React.ReactNode; tone?: "danger" }) {
  return (
    <div className={`card space-y-4 p-6 ${tone === "danger" ? "!border-red-200" : ""}`}>
      <h3 className="text-xl">{title}</h3>
      {children}
    </div>
  );
}

/** Accessible on/off switch. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal disabled:opacity-50 ${checked ? "bg-royal" : "bg-periwinkle-300"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? "left-[1.4rem]" : "left-0.5"}`} />
    </button>
  );
}

/** Small hook for "Saved." / error text under a form. */
export function useNote() {
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  return { note, say: (text: string, bad = false) => setNote({ text, bad }), el: note && <p role={note.bad ? "alert" : "status"} className={`text-sm ${note.bad ? "text-red-600" : "text-royal-dark"}`}>{note.text}</p> };
}
