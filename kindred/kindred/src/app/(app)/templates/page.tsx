"use client";
import { useEffect, useState } from "react";
import { TEMPLATE_LABELS } from "@/lib/constants";
import PageHeader from "@/components/PageHeader";

interface T { kind: string; subject: string; body: string; isDefault: boolean }

export default function Templates() {
  const [list, setList] = useState<T[]>([]);
  const [note, setNote] = useState("");
  const load = async () => setList((await (await fetch("/api/templates")).json()).templates);
  useEffect(() => { load(); }, []);
  const edit = (kind: string, k: "subject" | "body", v: string) => setList((l) => l.map((t) => (t.kind === kind ? { ...t, [k]: v } : t)));

  async function save(t: T) {
    await fetch("/api/templates", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t) });
    setNote(`${TEMPLATE_LABELS[t.kind]} saved.`); load();
  }
  async function reset(kind: string) { await fetch(`/api/templates?kind=${kind}`, { method: "DELETE" }); setNote(`${TEMPLATE_LABELS[kind]} reset.`); load(); }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Writing" title="Templates" description={<>Used for follow-ups, thank-you notes and the fallback draft writer. Placeholders: <code className="rounded bg-periwinkle-200/60 px-1 py-0.5 text-xs">{"{{firstName}} {{firm}} {{role}} {{senderFirst}} {{senderName}} {{senderOrg}} {{originalSubject}}"}</code> and, for the initial template, <code className="rounded bg-periwinkle-200/60 px-1 py-0.5 text-xs">{"{{connectionLabel}} {{connectionSentence}} {{senderIntro}}"}</code>.</>} />
      {note && <p role="status" className="mt-3 text-sm text-royal-dark">{note}</p>}
      <div className="mt-6 space-y-6">
        {list.map((t) => (
          <section key={t.kind} className="card space-y-3 p-6">
            <div className="flex items-center justify-between"><h2 className="text-2xl">{TEMPLATE_LABELS[t.kind]}</h2>{t.isDefault && <span className="chip">Default</span>}</div>
            {t.kind !== "SIGNATURE" && <div><label className="label" htmlFor={`s-${t.kind}`}>Subject</label><input id={`s-${t.kind}`} className="input" value={t.subject} onChange={(e) => edit(t.kind, "subject", e.target.value)} /></div>}
            <div><label className="label" htmlFor={`b-${t.kind}`}>{t.kind === "SIGNATURE" ? "Signature" : "Body"}</label><textarea id={`b-${t.kind}`} rows={t.kind === "SIGNATURE" ? 3 : 8} className="input leading-relaxed" value={t.body} onChange={(e) => edit(t.kind, "body", e.target.value)} /></div>
            <div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => save(t)}>Save</button>{!t.isDefault && <button className="btn-ghost btn-sm" onClick={() => reset(t.kind)}>Reset to default</button>}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
