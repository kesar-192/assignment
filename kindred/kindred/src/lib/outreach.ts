import { prisma } from "./prisma";
import { matchFounder, emailHooks } from "./founderMatch";
import { resolveRecipient } from "./sendGuard";
import { generateEmailWithLLM, type EmailContext } from "./llm";
import { getTemplate, renderTemplate } from "./templates";
import { addDays, nextBusinessSlot, nextWeekdaySlot, isBusinessTime, parseJson } from "./utils";
import { rankFacts } from "./facts";
import { isMet, metSet } from "./pastChats";
import { sendAs, AuthError } from "./send";
import { senderFirst, senderName, senderOrg, bookingUrl } from "./sender";
import type { Outreach, Person, User } from "@prisma/client";

type Full = Outreach & { person: Person; user: User };
const FU_KINDS = ["FOLLOWUP_1", "FOLLOWUP_2", "FOLLOWUP_3"];
const MAX_RETRIES = 3;
const first = (n: string) => n.trim().split(/\s+/)[0] || "there";

/** True if the user already met this person (Past chats). Drafting, scheduling and sending all check it. */
export const isPastChat = (userId: string, personId: string) => isMet(userId, personId);

async function senderIntro(user: User) {
  const org = senderOrg(user);
  if (org) return `, from ${org}`;
  const uni = await prisma.profileFact.findFirst({ where: { userId: user.id, type: "UNIVERSITY" }, orderBy: { createdAt: "asc" } });
  return uni ? `, a student at ${uni.value}` : "";
}

export async function defaultSignature(user: User) {
  const t = await getTemplate(user.id, "SIGNATURE");
  return renderTemplate(t.body, { senderFirst: senderFirst(user), senderName: senderName(user), senderOrg: senderOrg(user) });
}

/**
 * Build subject + body for a founder. The hook comes ONLY from genuine overlaps between the user's profile and the
 * founder / startup (shared school, shared employer, shared interests, skills fit, opt-in groups). With no overlap it
 * says so honestly and refers to what the startup actually builds. Open-source LLM first, rule-based template as fallback.
 */
export async function composeInitial(user: User, person: Person) {
  const founder = await prisma.founder.findFirst({ where: { personId: person.id }, include: { startup: true } });
  const facts = await rankFacts(user.id); // affinity groups are included only if the user opted in
  let hooks: ReturnType<typeof emailHooks> = [];
  if (founder) {
    const s = founder.startup;
    hooks = emailHooks(matchFounder(
      facts,
      { name: founder.name, education: parseJson(founder.education, []), pastCompanies: parseJson(founder.pastCompanies, []), groups: parseJson(founder.groups, []) },
      { name: s.name, sector: s.sector, stage: s.stage, hq: s.hq, founded: s.founded, tags: parseJson(s.tags, []), score: s.score, oneLiner: s.oneLiner },
    ));
  }
  const org = senderOrg(user);
  const fallback = founder ? `I've been following what ${founder.startup.name} is building (${founder.startup.oneLiner.toLowerCase()}) and wanted to learn more.` : "I came across your work and wanted to reach out.";
  const ctx: EmailContext = {
    senderName: senderName(user) || "a student", senderIntro: await senderIntro(user), firstName: first(person.name),
    role: person.role, firm: person.firm, connectionLabel: hooks[0]?.label ?? (founder ? `Interested in ${founder.startup.name}` : "Introduction"),
    connectionSentence: hooks.length ? hooks.slice(0, 2).map((h) => h.sentence).join(" ") : fallback, otherConnections: hooks.slice(1).map((h) => h.label),
  };
  let out: { subject: string; body: string };
  const ai = await generateEmailWithLLM(ctx);
  if (ai) out = { subject: org && !ai.subject.includes(org) ? `${ai.subject} | ${org}` : ai.subject, body: ai.body };
  else {
    const tpl = await getTemplate(user.id, "INITIAL");
    const vars = { ...ctx, senderFirst: senderFirst(user), senderOrg: org, senderOrgSuffix: org ? ` (${org})` : "" } as unknown as Record<string, string>;
    out = { subject: renderTemplate(tpl.subject, vars), body: renderTemplate(tpl.body, vars) };
  }
  if (user.includeBookingLink && user.bookingSlug) out.body += `\n\nIf it's easier, you can pick a time that suits you here: ${bookingUrl(user.bookingSlug)}`;
  return out;
}

const fullText = (o: { body: string; signature: string }) => `${o.body.trim()}\n\n${o.signature.trim()}`.trim();

async function deliver(o: Full, kind: string, subject: string, text: string, to: string, toSelf = false) {
  // Safe test mode: founders are never emailed. The guard decides where this really goes.
  const g = toSelf ? { to, subject, text, redirected: false, reason: "" } : resolveRecipient(o.user, o.person, to, subject, text);
  const log = (ok: boolean, error?: string) => prisma.messageLog.create({ data: { outreachId: o.id, kind, subject: g.subject, body: g.text, toEmail: g.to, intendedTo: to, redirected: g.redirected, ok, error } });
  if (!g.to) { await log(false, g.reason); return { ok: false as const, error: g.reason, auth: true, via: "" }; } // nothing to send to: keep the draft
  try {
    const r = await sendAs(o.user, { to: g.to, subject: g.subject, text: g.text });
    await log(true);
    return { ok: true as const, via: r.via, auth: false };
  } catch (e) {
    const error = (e as Error).message;
    if (!toSelf) await log(false, error);
    return { ok: false as const, error, auth: e instanceof AuthError, via: "" };
  }
}

const load = (id: string) => prisma.outreach.findUnique({ where: { id }, include: { person: true, user: true } });

/** Send (or retry) the first email. Delivery failure -> BOUNCED with automatic next-weekday retry. */
export async function sendInitial(id: string): Promise<{ ok: boolean; error?: string }> {
  const o = await load(id);
  if (!o) return { ok: false, error: "Not found" };
  if (o.user.deactivatedAt) return { ok: false, error: "Account is deactivated." };
  if (await isPastChat(o.userId, o.personId)) return { ok: false, error: "You already met this person (Past chats), so Kindred won't contact them." };
  const to = o.toEmail || o.person.email;
  const r = await deliver(o, "INITIAL", o.subject, fullText(o), to);
  const now = new Date();
  if (r.ok) {
    await prisma.outreach.update({
      where: { id },
      data: { status: "SENT", sentAt: now, sentVia: r.via, cycleStartAt: now, followUpsSent: 0, scheduledAt: null, retryAt: null, bounceReason: null, nextFollowUpAt: nextBusinessSlot(addDays(now, 7)), toEmail: to },
    });
    return { ok: true };
  }
  if (r.auth) { // mailbox needs reconnecting or no address yet: not a bounce, keep the draft
    await prisma.outreach.update({ where: { id }, data: { status: o.status === "SCHEDULED" ? "DRAFTED" : o.status, scheduledAt: null } });
    return { ok: false, error: r.error };
  }
  const count = o.bounceCount + 1;
  await prisma.outreach.update({
    where: { id },
    data: { status: "BOUNCED", bounceCount: count, bounceReason: r.error, scheduledAt: null, retryAt: count < MAX_RETRIES ? nextWeekdaySlot(now) : null },
  });
  return { ok: false, error: r.error };
}

export async function sendFollowUp(o: Full) {
  const step = o.followUpsSent + 1;
  const kind = FU_KINDS[step - 1];
  const tpl = await getTemplate(o.userId, kind);
  const vars = { firstName: first(o.person.name), firm: o.person.firm, role: o.person.role, originalSubject: o.subject.replace(/^re:\s*/i, ""), senderFirst: senderFirst(o.user), senderName: senderName(o.user), senderOrg: senderOrg(o.user) };
  const r = await deliver(o, kind, renderTemplate(tpl.subject, vars), `${renderTemplate(tpl.body, vars)}\n\n${o.signature.trim()}`, o.toEmail || o.person.email);
  if (!r.ok) return;
  const cycle = o.cycleStartAt ?? o.sentAt ?? new Date();
  await prisma.outreach.update({
    where: { id: o.id },
    data: { status: "FOLLOWUP_ACTIVE", followUpsSent: step, nextFollowUpAt: step < 3 ? nextBusinessSlot(addDays(cycle, 7 * (step + 1))) : null },
  });
}

export async function sendThanks(id: string) {
  const o = await load(id);
  if (!o) return { ok: false, error: "Not found" };
  const tpl = await getTemplate(o.userId, "THANKS");
  const vars = { firstName: first(o.person.name), firm: o.person.firm, role: o.person.role, senderFirst: senderFirst(o.user), senderName: senderName(o.user), senderOrg: senderOrg(o.user) };
  const r = await deliver(o, "THANKS", renderTemplate(tpl.subject, vars), `${renderTemplate(tpl.body, vars)}\n\n${o.signature.trim()}`, o.toEmail || o.person.email);
  if (r.ok) await prisma.outreach.update({ where: { id }, data: { status: "COMPLETED", nextFollowUpAt: null } });
  return r;
}

export async function sendPreview(id: string) {
  const o = await load(id);
  if (!o) return { ok: false, error: "Not found" };
  return deliver(o, "PREVIEW", `[Preview] ${o.subject}`, `To: ${o.toEmail || o.person.email}\n\n${fullText(o)}`, o.user.email, true);
}

/** Hard-deletes accounts whose 30-day grace period has ended. Cascades remove all of the user's data. */
export async function purgeDeletedAccounts(now = new Date()) {
  const due = await prisma.user.findMany({ where: { deletionScheduledAt: { lte: now } }, select: { id: true } });
  for (const u of due) await prisma.user.delete({ where: { id: u.id } });
  await prisma.exportJob.deleteMany({ where: { expiresAt: { lt: now } } });
  return due.length;
}

/** Cron entry point. Safe to call repeatedly; every step is idempotent via status/date checks. */
export async function tick(now = new Date()) {
  const result = { sent: 0, retried: 0, followUps: 0, purged: 0 };
  result.purged = await purgeDeletedAccounts(now);
  const live = { user: { deactivatedAt: null } }; // deactivated accounts never send

  const due = await prisma.outreach.findMany({ where: { status: "SCHEDULED", scheduledAt: { lte: now }, ...live } });
  for (const o of due) { await sendInitial(o.id); result.sent++; }

  if (!isBusinessTime(now)) return result; // retries + follow-ups only go out in business hours
  const retry = await prisma.outreach.findMany({ where: { status: "BOUNCED", retryAt: { lte: now }, ...live } });
  for (const o of retry) { await sendInitial(o.id); result.retried++; }

  const fu = await prisma.outreach.findMany({
    where: { status: { in: ["SENT", "FOLLOWUP_ACTIVE"] }, repliedAt: null, bookedAt: null, nextFollowUpAt: { lte: now }, followUpsSent: { lt: 3 }, ...live },
    include: { person: true, user: true },
  });
  const met = new Map<string, Set<string>>();
  for (const o of fu) {
    if (!met.has(o.userId)) met.set(o.userId, await metSet(o.userId, fu.filter((x) => x.userId === o.userId).map((x) => x.person)));
    if (met.get(o.userId)!.has(o.person.id)) { await prisma.outreach.update({ where: { id: o.id }, data: { status: "COMPLETED", nextFollowUpAt: null } }); continue; }
    await sendFollowUp(o); result.followUps++;
  }
  return result;
}

