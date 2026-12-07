"use client";
import { useEffect, useState } from "react";
import { Card, Section, Switch, call, useNote } from "./ui";
import type { Conn, SectionProps } from "./types";

const DAYS: [number, string][] = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]];
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const PROVIDER_LABEL = { google: "Google", microsoft: "Microsoft" };
const LABEL: Record<string, string> = { "google-EMAIL": "Gmail", "microsoft-EMAIL": "Outlook", "google-CALENDAR": "Google Calendar", "microsoft-CALENDAR": "Outlook Calendar" };

function ConnectionRow({ provider, kind, acct, reload }: { provider: "google" | "microsoft"; kind: "EMAIL" | "CALENDAR" } & SectionProps) {
  const c: Conn | undefined = acct.connections.find((x) => x.provider === provider && x.kind === kind);
  const available = acct.providers[provider];
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="font-medium">{LABEL[`${provider}-${kind}`]}</p>
        <p className="muted">
          {c ? (c.status === "ACTIVE" ? `Connected as ${c.email}` : `${c.email}: sign-in expired, reconnect to continue`) : available ? "Not connected" : `${PROVIDER_LABEL[provider]} sign-in isn't set up on this server yet`}
        </p>
      </div>
      <div className="flex gap-2">
        {c && <button className="btn-ghost btn-sm" onClick={async () => { await call(`/api/connections/${c.id}`, "DELETE"); reload(); }}>Disconnect</button>}
        {(!c || c.status !== "ACTIVE") && (available
          ? <a className="btn-primary btn-sm" href={`/api/connections/start?provider=${provider}&kind=${kind}`}>{c ? "Reconnect" : "Connect"}</a>
          : <button className="btn-primary btn-sm" disabled>Connect</button>)}
      </div>
    </li>
  );
}

export default function OutreachSettings({ acct, reload }: SectionProps) {
  const u = acct.user;
  const [banner, setBanner] = useState<{ text: string; bad?: boolean } | null>(null);
  const [days, setDays] = useState(() => DAYS.map(([wd]) => { const s = acct.availability.find((a) => a.weekday === wd); return { wd, on: !!s, start: toTime(s?.startMin ?? 600), end: toTime(s?.endMin ?? 960) }; }));
  const [tz, setTz] = useState(u.timezone);
  const [zones, setZones] = useState<string[]>([u.timezone]);
  const [preview, setPreview] = useState<{ total: number; slots: string[] } | null>(null);
  const [goal, setGoal] = useState({ weeklyGoal: u.weeklyGoal, goalMetric: u.goalMetric, dailyLimit: u.dailyLimit });
  const avail = useNote(), goals = useNote(), mail = useNote(), link = useNote();

  useEffect(() => {
    const z = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone");
    if (z) setZones(z.includes(u.timezone) ? z : [u.timezone, ...z]);
    const q = new URLSearchParams(window.location.search);
    if (q.get("connected")) setBanner({ text: `${LABEL[q.get("connected")!.replace("-", "-")] ?? "Account"} connected.` });
    const err = q.get("error");
    if (err) setBanner({ bad: true, text: ({ not_configured: "That provider isn't configured on this server.", denied: "You cancelled the connection.", state_mismatch: "The connection attempt expired. Try again.", exchange_failed: "The provider rejected the connection. Try again." } as Record<string, string>)[err] ?? "Couldn't connect." });
  }, [u.timezone]);

  const hasCalendar = acct.connections.some((c) => c.kind === "CALENDAR" && c.status === "ACTIVE");

  async function saveHours() {
    const slots = days.filter((d) => d.on).map((d) => ({ weekday: d.wd, startMin: toMin(d.start), endMin: toMin(d.end) }));
    const r = await call("/api/account/availability", "PUT", { timezone: tz, slots });
    r.ok ? avail.say("Weekly hours saved.") : avail.say(r.data.error, true); reload();
  }
  async function loadPreview() {
    const r = await call("/api/availability/preview", "GET");
    if (r.ok) { setPreview(r.data); avail.say(`${r.data.total} open slot${r.data.total === 1 ? "" : "s"} in the next 14 days.`); } else { setPreview(null); avail.say(r.data.error ?? "Couldn't check your calendar.", true); }
  }
  async function saveGoals() {
    const r = await call("/api/account", "PATCH", { weeklyGoal: Number(goal.weeklyGoal), goalMetric: goal.goalMetric, dailyLimit: Number(goal.dailyLimit) });
    r.ok ? goals.say("Saved.") : goals.say(r.data.error, true); reload();
  }
  const patch = async (b: object) => { await call("/api/account", "PATCH", b); reload(); };

  return (
    <Section id="outreach" title="Outreach" intro="Where emails are sent from, when you're free to meet, and how many people you want to reach each week.">
      {banner && <p role={banner.bad ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${banner.bad ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>{banner.text}</p>}

      <Card title="Safe test mode">
        <p className="text-sm text-ink/80">{u.sendMode === "test"
          ? "Test mode is ON. Nothing is ever emailed to a founder: every send is delivered to your test address instead, labelled with who it was written for."
          : "Live mode is on for this server. Sample founders are still always redirected to your test address."}</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[16rem] flex-1"><label className="label" htmlFor="te">Test address</label><input id="te" type="email" className="input" placeholder={u.email} defaultValue={u.testEmail ?? ""} onBlur={async (e) => { const r = await call("/api/account", "PATCH", { testEmail: e.target.value }); r.ok ? mail.say("Test address saved.") : mail.say(r.data.error, true); reload(); }} /></div>
        </div>
        <p className="muted">Leave blank to use your account email. Mode is set by <code>SEND_MODE</code> on the server (default <code>test</code>).</p>
      </Card>

      <Card title="Send from your own email">
        <p className="text-sm text-ink/80">Connect Gmail or Outlook and approved drafts in Messages are sent from your address. Kindred asks only for permission to send mail. You can still copy any draft and send it yourself.</p>
        <ul className="divide-y divide-periwinkle-100">
          <ConnectionRow provider="google" kind="EMAIL" acct={acct} reload={reload} />
          <ConnectionRow provider="microsoft" kind="EMAIL" acct={acct} reload={reload} />
        </ul>
        <fieldset className="space-y-2">
          <legend className="label">When a mailbox is connected</legend>
          {([["connected", "Send from my connected mailbox"], ["smtp", "Always use Kindred's own sender (replies come to your email)"]] as const).map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 text-sm"><input type="radio" name="sendvia" checked={u.sendVia === v} onChange={async () => { await patch({ sendVia: v }); mail.say("Saved."); }} />{l}</label>
          ))}
        </fieldset>
        {mail.el}
      </Card>

      <Card title="Calendar and weekly hours">
        <p className="text-sm text-ink/80">Contacts only see times that are inside your weekly hours <em>and</em> free on every connected calendar. Kindred reads busy/free time only, never event details.</p>
        <ul className="divide-y divide-periwinkle-100">
          <ConnectionRow provider="google" kind="CALENDAR" acct={acct} reload={reload} />
          <ConnectionRow provider="microsoft" kind="CALENDAR" acct={acct} reload={reload} />
        </ul>
        {!hasCalendar && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">No calendar connected: contacts would see your weekly hours without conflict checks. Connect one before sharing your booking link.</p>}

        <div>
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <div className="min-w-[14rem] flex-1"><label className="label" htmlFor="tz">Time zone</label>
              <select id="tz" className="input" value={tz} onChange={(e) => setTz(e.target.value)}>{zones.map((z) => <option key={z}>{z}</option>)}</select></div>
            <button className="btn-ghost btn-sm" onClick={() => setDays(days.map((d) => ({ ...d, on: d.wd >= 1 && d.wd <= 5, start: "10:00", end: "16:00" })))}>Mon–Fri, 10:00–16:00</button>
          </div>
          <ul className="space-y-2">
            {days.map((d, i) => (
              <li key={d.wd} className="flex flex-wrap items-center gap-3">
                <label className="flex w-32 items-center gap-2 text-sm font-medium"><input type="checkbox" checked={d.on} onChange={(e) => setDays(days.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} />{DAYS[i][1]}</label>
                {d.on ? (
                  <>
                    <input type="time" aria-label={`${DAYS[i][1]} start`} className="input w-auto" value={d.start} onChange={(e) => setDays(days.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} />
                    <span className="text-ink/50">to</span>
                    <input type="time" aria-label={`${DAYS[i][1]} end`} className="input w-auto" value={d.end} onChange={(e) => setDays(days.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} />
                  </>
                ) : <span className="muted">Unavailable</span>}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-center gap-3"><button className="btn-primary" onClick={saveHours}>Save weekly hours</button><button className="btn-ghost" onClick={loadPreview}>Preview open slots</button>{avail.el}</div>
        {preview && preview.slots.length > 0 && <ul className="flex flex-wrap gap-2 text-xs">{preview.slots.map((s) => <li key={s} className="chip">{new Date(s).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: tz })}</li>)}</ul>}

        <div className="space-y-3 border-t border-periwinkle-100 pt-4">
          <div className="flex items-start justify-between gap-4">
            <div><p className="font-medium">Add my booking link to first emails</p><p className="muted">Contacts open a page with only your open slots and request one.</p></div>
            <Switch checked={u.includeBookingLink} onChange={(v) => patch({ includeBookingLink: v })} label="Add booking link to first emails" />
          </div>
          <div className="flex gap-2"><input readOnly aria-label="Your booking link" className="input" value={u.bookingUrl} onFocus={(e) => e.target.select()} />
            <button className="btn-ghost shrink-0" onClick={async () => { try { await navigator.clipboard.writeText(u.bookingUrl); link.say("Link copied."); } catch { link.say("Select the link and copy it.", true); } }}>Copy</button></div>
          {link.el}
        </div>
      </Card>

      <Card title="Weekly goal and pacing">
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label" htmlFor="wg">Per week</label><input id="wg" type="number" min={1} max={100} className="input" value={goal.weeklyGoal} onChange={(e) => setGoal({ ...goal, weeklyGoal: Number(e.target.value) })} /></div>
          <div><label className="label" htmlFor="gm">Counts</label>
            <select id="gm" className="input" value={goal.goalMetric} onChange={(e) => setGoal({ ...goal, goalMetric: e.target.value })}><option value="outreach">Emails sent</option><option value="chats">Coffee chats booked</option></select></div>
          <div><label className="label" htmlFor="dl">Daily send limit</label><input id="dl" type="number" min={1} max={50} className="input" value={goal.dailyLimit} onChange={(e) => setGoal({ ...goal, dailyLimit: Number(e.target.value) })} /></div>
        </div>
        <p className="muted">Your weekly progress shows on the Pipeline page. The daily limit caps how many emails a scheduled batch sends per business day.</p>
        <div className="flex flex-wrap items-center gap-3"><button className="btn-primary" onClick={saveGoals}>Save goal</button>{goals.el}</div>
      </Card>
    </Section>
  );
}
