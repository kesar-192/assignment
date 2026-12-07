export function parseJson<T>(s: string | null | undefined, fallback: T): T {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

export const firstName = (name?: string | null) => (name ?? "").trim().split(/\s+/)[0] || "there";

export const TZ = () => process.env.BUSINESS_TZ || "Asia/Kolkata";

function parts(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hour: "numeric", hour12: false });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { weekday: p.weekday as string, hour: Number(p.hour) % 24 };
}

/** Mon-Fri, 09:00-16:59 in BUSINESS_TZ */
export function isBusinessTime(d: Date, tz = TZ()) {
  const { weekday, hour } = parts(d, tz);
  return !["Sat", "Sun"].includes(weekday) && hour >= 9 && hour < 17;
}

/** Snap a date forward to the next business-hours slot (no-op if already inside one). */
export function nextBusinessSlot(d: Date, tz = TZ()) {
  let t = new Date(d);
  for (let i = 0; i < 24 * 4 * 8 && !isBusinessTime(t, tz); i++) t = new Date(t.getTime() + 15 * 60_000);
  return t;
}

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

/** Next weekday (tomorrow or later), snapped to business hours. Used for bounce retries. */
export const nextWeekdaySlot = (d: Date) => nextBusinessSlot(addDays(d, 1));

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function tzParts(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", weekday: "short" });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second, wd: WD.indexOf(p.weekday) };
}
const tzOffsetMs = (d: Date, tz: string) => { const p = tzParts(d, tz); return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(d.getTime() / 1000) * 1000; };
/** Wall-clock time in `tz` -> UTC Date (handles day overflow, e.g. d = 0 or 32). */
export function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, tz: string) {
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  const guess = naive - tzOffsetMs(new Date(naive), tz);
  return new Date(naive - tzOffsetMs(new Date(guess), tz));
}
export const dayKey = (d: Date, tz: string) => { const p = tzParts(d, tz); return `${p.y}-${p.mo}-${p.d}`; };
/** Monday 00:00 of the current week in `tz`, as a UTC Date. */
export function startOfWeekUtc(tz: string, now = new Date()) {
  const p = tzParts(now, tz);
  return zonedToUtc(p.y, p.mo, p.d - ((p.wd + 6) % 7), 0, 0, tz);
}
export const validTz = (tz: string) => { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; } };
