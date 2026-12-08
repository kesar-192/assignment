"use client";
import { useEffect, useRef, useState } from "react";
import Papa from "papaparse";
import PageHeader from "@/components/PageHeader";

interface PC { id: string; name: string; firm: string | null; linkedinUrl: string | null; personId: string | null }

export default function PastChats() {
  const [items, setItems] = useState<PC[]>([]);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const load = async () => setItems((await (await fetch("/api/past-chats")).json()).items);
  useEffect(() => { load(); }, []);

  async function submit(entries: { name?: string; firm?: string; linkedinUrl?: string }[]) {
    const r = await fetch("/api/past-chats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entries }) });
    const d = await r.json();
    setNote(r.ok ? `Added ${d.total}. Matched ${d.matched} in the directory${d.scheduledMovedToDrafts ? `; ${d.scheduledMovedToDrafts} scheduled draft(s) moved back to Drafts` : ""}.` : d.error);
    setText(""); load();
  }
  const fromText = () => submit(text.split(/\r?\n|;/).map((n) => ({ name: n.trim() })).filter((e) => e.name));
  const fromCsv = (f: File) => Papa.parse<Record<string, string>>(f, {
    header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase(),
    complete: (res) => submit(res.data.map((r) => ({ name: r.name, firm: r.firm, linkedinUrl: r.linkedin_url }))),
  });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Settings" title="Past chats" description="Tell Kindred who you've already contacted. They're marked Completed, and any scheduled drafts for them go back to Drafts." />
      <section className="card mt-6 space-y-4 p-6">
        <div><label className="label" htmlFor="names">Paste names (one per line)</label><textarea id="names" rows={4} className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Aarav Mehta\nIshita Verma"} /></div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={!text.trim()} onClick={fromText}>Add names</button>
          <button className="btn-ghost" onClick={() => file.current?.click()}>Upload CSV</button>
          <span className="muted">Columns: name, firm, linkedin_url</span>
          <input ref={file} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && fromCsv(e.target.files[0])} />
        </div>
        {note && <p role="status" className="text-sm text-royal-dark">{note}</p>}
      </section>
      <ul className="card mt-6 divide-y divide-periwinkle-100">
        {items.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-3 p-4">
            <span><span className="font-medium">{i.name}</span>{i.firm && <span className="muted"> · {i.firm}</span>}</span>
            <span className="flex items-center gap-3">
              <span className={`chip ${i.personId ? "" : "opacity-60"}`}>{i.personId ? "Completed" : "Not in directory"}</span>
              <button className="rounded text-xs text-red-600 hover:underline" onClick={async () => { await fetch(`/api/past-chats/${i.id}`, { method: "DELETE" }); load(); }}>Remove</button>
            </span>
          </li>
        ))}
        {!items.length && <li className="p-8 text-center text-sm text-ink/60">No past chats yet.</li>}
      </ul>
    </div>
  );
}
