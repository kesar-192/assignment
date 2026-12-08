"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { Card, Section, call, useNote } from "./ui";
import type { SectionProps } from "./types";

interface Job { id: string; status: string; createdAt: string; expiresAt: string | null; error: string | null }

export default function DataDeletion({ acct }: SectionProps) {
  const [job, setJob] = useState<Job | null>(null);
  const [busy, setBusy] = useState(false);
  const ex = useNote(), del = useNote();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const timer = useRef<ReturnType<typeof setInterval>>();

  const check = useCallback(async () => {
    const r = await call("/api/account/export", "GET");
    setJob(r.data.job ?? null);
    return r.data.job as Job | null;
  }, []);
  useEffect(() => { check(); return () => clearInterval(timer.current); }, [check]);

  async function prepare() {
    setBusy(true); ex.say("Preparing your file…");
    const r = await call("/api/account/export", "POST");
    if (!r.ok) { ex.say(r.data.error ?? "Couldn't start the export.", true); setBusy(false); return; }
    clearInterval(timer.current);
    let tries = 0;
    timer.current = setInterval(async () => {
      const j = await check();
      if (++tries > 20 || !j || ["READY", "FAILED", "EXPIRED"].includes(j.status)) {
        clearInterval(timer.current); setBusy(false);
        j?.status === "READY" ? ex.say("Your file is ready.") : j?.status === "FAILED" ? ex.say("The export failed. Try again.", true) : ex.say("Still working. Use “Check status” in a moment.");
      }
    }, 1500);
  }

  async function status() { const j = await check(); ex.say(j ? `Status: ${j.status.toLowerCase()}.` : "No export yet. Prepare a file first."); }

  async function remove() {
    const r = await call("/api/account/delete", "POST", { confirmEmail: confirm });
    if (!r.ok) { del.say(r.data.error, true); return; }
    await signOut({ callbackUrl: "/" });
  }

  return (
    <Section id="data" title="Data & Deletion" intro="Take your data with you, or close your account.">
      <Card title="Your data">
        <p className="text-sm text-ink/80">A single .json file with your profile and extracted resume facts, settings, related startups, contacts, messages, pipeline status and past chats. It never includes your password, session tokens or the credentials of connected accounts. Files are kept for 24 hours.</p>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={busy} onClick={prepare}>{busy ? "Preparing…" : "Prepare data file"}</button>
          <button className="btn-ghost" onClick={status}>Check status</button>
          {job?.status === "READY" && <a className="btn-ghost border-royal text-royal" href={`/api/account/export/${job.id}/download`} download>Download .json</a>}
        </div>
        {job && <p className="muted">Latest request: {new Date(job.createdAt).toLocaleString()} · {job.status.toLowerCase()}{job.status === "READY" && job.expiresAt ? ` · expires ${new Date(job.expiresAt).toLocaleString()}` : ""}</p>}
        {ex.el}
      </Card>

      <Card title="Delete account" tone="danger">
        <p className="text-sm text-ink/80">Deleting your account signs you out and deactivates it immediately: scheduled emails and follow-ups stop and your connected mailboxes and calendars are disconnected. Your data is permanently deleted after 30 days. If you sign back in before then, you can restore the account.</p>
        <button className="btn border border-red-300 bg-white text-red-700 hover:bg-red-50" onClick={() => { setOpen(true); setConfirm(""); del.say(""); }}>Delete account</button>
      </Card>

      {open && (
        <div className="anim-fade fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={() => setOpen(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="del-title" className="card anim-pop w-full max-w-md space-y-4 p-6 shadow-pop" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
            <h3 id="del-title" className="text-2xl">Delete your account?</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink/80">
              <li>You're signed out and the account is deactivated now.</li>
              <li>Scheduled sends and follow-ups are cancelled.</li>
              <li>Permanent deletion happens after 30 days. Sign in before then to restore it.</li>
              <li>Download your data first if you want a copy.</li>
            </ul>
            <div><label className="label" htmlFor="ce">Type <b>{acct.user.email}</b> to confirm</label><input id="ce" autoFocus className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
            {del.el}
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn bg-red-600 text-white hover:bg-red-700" disabled={confirm.trim().toLowerCase() !== acct.user.email} onClick={remove}>Delete account</button>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
