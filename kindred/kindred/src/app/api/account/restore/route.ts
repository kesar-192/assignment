import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

/** Cancels a pending deletion during the grace period. Connections were removed, so mailboxes must be reconnected. */
export async function POST() {
  const userId = await getUserId({ allowDeactivated: true });
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.user.update({ where: { id: userId }, data: { deactivatedAt: null, deletionScheduledAt: null } });
  return NextResponse.json({ ok: true });
}
