import { prisma } from "./prisma";
import { dayKey, nextBusinessSlot, TZ } from "./utils";
import { metSet } from "./pastChats";

/**
 * "Daily outreach batch": spread approved drafts across business days, at most `dailyLimit` per day,
 * staggered through the day (never a burst). Counts sends already scheduled so the cap holds across batches.
 */
export async function scheduleBatch(userId: string, ids?: string[]) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { dailyLimit: true } });
  const tz = TZ();
  const drafts = await prisma.outreach.findMany({
    where: { userId, status: "DRAFTED", subject: { not: "" }, ...(ids?.length ? { id: { in: ids } } : {}) },
    include: { person: true }, orderBy: { createdAt: "asc" },
  });
  const met = await metSet(userId, drafts.map((d) => d.person));
  const queue = drafts.filter((d) => !met.has(d.person.id));

  const existing = await prisma.outreach.findMany({ where: { userId, status: "SCHEDULED", scheduledAt: { not: null } }, select: { scheduledAt: true } });
  const perDay = new Map<string, number>();
  for (const e of existing) { const k = dayKey(e.scheduledAt!, tz); perDay.set(k, (perDay.get(k) ?? 0) + 1); }

  const gapMin = Math.max(20, Math.floor(420 / user.dailyLimit)); // spread over a ~7h business day
  let t = nextBusinessSlot(new Date(Date.now() + 10 * 60_000), tz);
  const out: { id: string; at: Date }[] = [];
  for (const d of queue) {
    for (let guard = 0; guard < 400; guard++) {
      t = nextBusinessSlot(t, tz);
      const k = dayKey(t, tz);
      if ((perDay.get(k) ?? 0) < user.dailyLimit) break;
      t = new Date(t.getTime() + 3600_000); // day is full: move on until the local date changes
    }
    perDay.set(dayKey(t, tz), (perDay.get(dayKey(t, tz)) ?? 0) + 1);
    out.push({ id: d.id, at: t });
    t = new Date(t.getTime() + gapMin * 60_000);
  }
  for (const o of out) await prisma.outreach.update({ where: { id: o.id }, data: { status: "SCHEDULED", scheduledAt: o.at } });
  return { scheduled: out.length, skippedAlreadyMet: drafts.length - queue.length, first: out[0]?.at ?? null, last: out[out.length - 1]?.at ?? null };
}
