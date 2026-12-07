import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { revoke } from "@/lib/connections";

/**
 * Deactivates immediately, hard-deletes after 30 days (see purgeDeletedAccounts in the cron tick).
 * Body: { confirmEmail } must match the account email.
 */
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { confirmEmail } = await req.json();
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if ((confirmEmail ?? "").trim().toLowerCase() !== u.email) return NextResponse.json({ error: "Type your account email exactly to confirm." }, { status: 400 });

  const accounts = await prisma.connectedAccount.findMany({ where: { userId } });
  for (const a of accounts) await revoke(a); // best effort; rows are removed regardless
  const at = new Date();
  const purgeAt = new Date(at.getTime() + 30 * 86_400_000);
  await prisma.$transaction([
    prisma.connectedAccount.deleteMany({ where: { userId } }),
    prisma.exportJob.deleteMany({ where: { userId } }),
    prisma.outreach.updateMany({ where: { userId, status: "SCHEDULED" }, data: { status: "DRAFTED", scheduledAt: null } }),
    prisma.outreach.updateMany({ where: { userId }, data: { nextFollowUpAt: null } }),
    prisma.user.update({ where: { id: userId }, data: { deactivatedAt: at, deletionScheduledAt: purgeAt } }),
  ]);
  return NextResponse.json({ deletionScheduledAt: purgeAt });
}
