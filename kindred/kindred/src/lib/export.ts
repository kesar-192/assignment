import { prisma } from "./prisma";

/**
 * Builds the user's data file. Every table is read with an explicit `select`, so password hashes,
 * session data and OAuth tokens can never leak into the export by accident.
 */
export async function buildExport(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { email: true, name: true, displayName: true, orgName: true, provider: true, onboarded: true, affinityEnabled: true, weeklyGoal: true, goalMetric: true, dailyLimit: true, sendVia: true, includeBookingLink: true, timezone: true, createdAt: true },
  });
  const [facts, templates, availability, connections, pastChats, outreach] = await Promise.all([
    prisma.profileFact.findMany({ where: { userId }, select: { type: true, value: true, source: true, createdAt: true } }),
    prisma.template.findMany({ where: { userId }, select: { kind: true, subject: true, body: true } }),
    prisma.availabilitySlot.findMany({ where: { userId }, select: { weekday: true, startMin: true, endMin: true } }),
    prisma.connectedAccount.findMany({ where: { userId }, select: { kind: true, provider: true, email: true, status: true, createdAt: true } }), // no tokens
    prisma.pastChat.findMany({ where: { userId }, select: { name: true, firm: true, linkedinUrl: true, createdAt: true } }),
    prisma.outreach.findMany({
      where: { userId },
      select: {
        status: true, subject: true, body: true, signature: true, toEmail: true, scheduledAt: true, sentAt: true, sentVia: true, followUpsSent: true, nextFollowUpAt: true, repliedAt: true, bookedAt: true, bounceReason: true, createdAt: true,
        person: { select: { id: true, name: true, role: true, firm: true, city: true, country: true, email: true, linkedinUrl: true } },
        logs: { select: { kind: true, subject: true, body: true, toEmail: true, ok: true, error: true, createdAt: true } },
      },
    }),
  ]);
  const personIds = outreach.map((o) => o.person.id);
  const founders = await prisma.founder.findMany({ where: { personId: { in: personIds } }, select: { name: true, title: true, startup: { select: { name: true, website: true, sector: true, stage: true, hq: true, founded: true, score: true, oneLiner: true } } } });
  const startups = Array.from(new Map(founders.map((f) => [f.startup.name, f.startup])).values());

  return {
    exportedAt: new Date().toISOString(),
    note: "Excludes password hash, session tokens and OAuth credentials. The uploaded resume PDF is not stored; the facts extracted from it are under profile.facts (source: resume).",
    profile: { account: user, facts },
    settings: { templates, weeklyAvailability: availability, connectedAccounts: connections },
    startups: { relatedToYourContacts: startups },
    contacts: outreach.map((o) => o.person),
    messages: outreach.map((o) => ({ contact: o.person.name, subject: o.subject, body: o.body, signature: o.signature, to: o.toEmail, sentVia: o.sentVia, log: o.logs })),
    pipeline: outreach.map((o) => ({ contact: o.person.name, firm: o.person.firm, status: o.status, scheduledAt: o.scheduledAt, sentAt: o.sentAt, followUpsSent: o.followUpsSent, nextFollowUpAt: o.nextFollowUpAt, repliedAt: o.repliedAt, bookedAt: o.bookedAt, bounceReason: o.bounceReason })),
    pastChats,
  };
}

/** Claims and builds a PENDING job. Safe to call from both the POST and the status poll. */
export async function runExportJob(id: string) {
  const claimed = await prisma.exportJob.updateMany({ where: { id, status: "PENDING" }, data: { status: "BUILDING" } });
  if (!claimed.count) return;
  const job = await prisma.exportJob.findUnique({ where: { id } });
  if (!job) return;
  try {
    const data = JSON.stringify(await buildExport(job.userId), null, 2);
    await prisma.exportJob.update({ where: { id }, data: { status: "READY", data, error: null, completedAt: new Date(), expiresAt: new Date(Date.now() + 24 * 3600_000) } });
  } catch (e) {
    await prisma.exportJob.update({ where: { id }, data: { status: "FAILED", error: (e as Error).message.slice(0, 200) } });
  }
}
