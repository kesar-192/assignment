import { prisma } from "./prisma";
import { getAccessToken } from "./connections";
import { tzParts, zonedToUtc } from "./utils";

const SLOT_MIN = 30;
const NOTICE_MS = 12 * 3600_000;

interface Busy { start: number; end: number }

async function googleBusy(token: string, from: Date, to: Date): Promise<Busy[]> {
  const r = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: "primary" }] }),
  });
  if (!r.ok) throw new Error("Google Calendar lookup failed");
  const j = await r.json();
  return (j.calendars?.primary?.busy ?? []).map((b: { start: string; end: string }) => ({ start: +new Date(b.start), end: +new Date(b.end) }));
}

async function outlookBusy(token: string, from: Date, to: Date): Promise<Busy[]> {
  const q = new URLSearchParams({ startDateTime: from.toISOString(), endDateTime: to.toISOString(), $select: "start,end,showAs", $top: "200" });
  const r = await fetch(`https://graph.microsoft.com/v1.0/me/calendarView?${q}`, { headers: { Authorization: `Bearer ${token}`, Prefer: 'outlook.timezone="UTC"' } });
  if (!r.ok) throw new Error("Outlook Calendar lookup failed");
  const j = await r.json();
  return (j.value ?? []).filter((e: { showAs: string }) => e.showAs !== "free").map((e: { start: { dateTime: string }; end: { dateTime: string } }) => ({ start: +new Date(e.start.dateTime + "Z"), end: +new Date(e.end.dateTime + "Z") }));
}

/**
 * Open, conflict-free 30-minute slots over the next `days` days: weekly hours minus busy time from every
 * connected calendar. If a connected calendar cannot be read, this throws so no unchecked slot is ever shown.
 */
export async function openSlots(userId: string, days = 14): Promise<{ tz: string; slots: Date[] }> {
  const [user, windows, cals] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } }),
    prisma.availabilitySlot.findMany({ where: { userId } }),
    prisma.connectedAccount.findMany({ where: { userId, kind: "CALENDAR", status: "ACTIVE" } }),
  ]);
  const tz = user.timezone || process.env.BUSINESS_TZ || "Asia/Kolkata";
  const now = new Date();
  const horizon = new Date(now.getTime() + days * 86_400_000);

  const candidates: Date[] = [];
  const today = tzParts(now, tz);
  for (let i = 0; i <= days; i++) {
    const wd = (today.wd + i) % 7;
    for (const w of windows.filter((x) => x.weekday === wd)) {
      for (let m = w.startMin; m + SLOT_MIN <= w.endMin; m += SLOT_MIN) {
        const t = zonedToUtc(today.y, today.mo, today.d + i, Math.floor(m / 60), m % 60, tz);
        if (+t >= +now + NOTICE_MS && +t < +horizon) candidates.push(t);
      }
    }
  }
  if (!candidates.length) return { tz, slots: [] };

  const busy: Busy[] = [];
  for (const c of cals) {
    const token = await getAccessToken(c);
    busy.push(...(await (c.provider === "google" ? googleBusy : outlookBusy)(token, now, horizon)));
  }
  const slots = candidates.filter((t) => !busy.some((b) => +t < b.end && +t + SLOT_MIN * 60_000 > b.start)).sort((a, b) => +a - +b);
  return { tz, slots };
}
