import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

/** The local preview log: every email Kindred produced, who it was written for, and where it actually went. */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const items = await prisma.messageLog.findMany({
    where: { outreach: { userId } }, orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, kind: true, subject: true, body: true, toEmail: true, intendedTo: true, redirected: true, ok: true, error: true, createdAt: true, outreach: { select: { person: { select: { name: true, firm: true } } } } },
  });
  return NextResponse.json({ items });
}
