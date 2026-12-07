import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { configured } from "@/lib/connections";
import { startOfWeekUtc, validTz } from "@/lib/utils";
import { bookingUrl } from "@/lib/sender";
import { sendMode } from "@/lib/sendGuard";

export async function GET() {
  const userId = await getUserId({ allowDeactivated: true });
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!u.bookingSlug) u = await prisma.user.update({ where: { id: userId }, data: { bookingSlug: crypto.randomBytes(8).toString("base64url") } });

  const tz = u.timezone || process.env.BUSINESS_TZ || "Asia/Kolkata";
  const weekStart = startOfWeekUtc(tz);
  const [connections, availability, groups, sent, booked] = await Promise.all([
    prisma.connectedAccount.findMany({ where: { userId }, select: { id: true, kind: true, provider: true, email: true, status: true } }), // never tokens
    prisma.availabilitySlot.findMany({ where: { userId }, select: { weekday: true, startMin: true, endMin: true } }),
    prisma.profileFact.findMany({ where: { userId, type: "GROUP" }, select: { id: true, value: true, source: true } }),
    prisma.outreach.count({ where: { userId, sentAt: { gte: weekStart } } }),
    prisma.outreach.count({ where: { userId, bookedAt: { gte: weekStart } } }),
  ]);
  return NextResponse.json({
    user: {
      email: u.email, name: u.name, displayName: u.displayName, orgName: u.orgName, provider: u.provider, hasPassword: !!u.passwordHash,
      affinityEnabled: u.affinityEnabled, weeklyGoal: u.weeklyGoal, goalMetric: u.goalMetric, dailyLimit: u.dailyLimit, sendVia: u.sendVia,
      includeBookingLink: u.includeBookingLink, testEmail: u.testEmail, sendMode: sendMode(), timezone: tz, bookingUrl: bookingUrl(u.bookingSlug!), deactivatedAt: u.deactivatedAt, deletionScheduledAt: u.deletionScheduledAt,
    },
    connections, availability, groups: groups.map((g) => ({ id: g.id, name: g.value, category: g.source.split(":")[1] ?? "other" })),
    providers: { google: configured("google"), microsoft: configured("microsoft") },
    weekly: { sent, booked, goal: u.weeklyGoal, metric: u.goalMetric },
  });
}

export async function PATCH(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json();
  const data: Record<string, unknown> = {};
  const int = (v: unknown, lo: number, hi: number) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : null);

  if ("displayName" in b) data.displayName = String(b.displayName ?? "").trim().slice(0, 60) || null;
  if ("orgName" in b) data.orgName = String(b.orgName ?? "").trim().slice(0, 40) || null;
  if ("weeklyGoal" in b) { const n = int(b.weeklyGoal, 1, 100); if (n === null) return NextResponse.json({ error: "Weekly goal must be a whole number from 1 to 100." }, { status: 400 }); data.weeklyGoal = n; }
  if ("dailyLimit" in b) { const n = int(b.dailyLimit, 1, 50); if (n === null) return NextResponse.json({ error: "Daily limit must be a whole number from 1 to 50." }, { status: 400 }); data.dailyLimit = n; }
  if ("goalMetric" in b && ["outreach", "chats"].includes(b.goalMetric)) data.goalMetric = b.goalMetric;
  if ("sendVia" in b && ["connected", "smtp"].includes(b.sendVia)) data.sendVia = b.sendVia;
  if ("testEmail" in b) { const t = String(b.testEmail ?? "").trim(); if (t && !/^\S+@\S+\.\S+$/.test(t)) return NextResponse.json({ error: "Enter a valid test email." }, { status: 400 }); data.testEmail = t || null; }
  if ("includeBookingLink" in b) data.includeBookingLink = !!b.includeBookingLink;
  if ("affinityEnabled" in b) data.affinityEnabled = !!b.affinityEnabled;
  if ("timezone" in b) { if (!validTz(b.timezone)) return NextResponse.json({ error: "Unknown timezone." }, { status: 400 }); data.timezone = b.timezone; }

  if (b.affinityEnabled === false && b.clearGroups) await prisma.profileFact.deleteMany({ where: { userId, type: "GROUP" } });
  await prisma.user.update({ where: { id: userId }, data });
  return NextResponse.json({ ok: true });
}
