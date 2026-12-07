import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { metSet } from "@/lib/pastChats";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const startups = await prisma.startup.findMany({ orderBy: { score: "desc" }, include: { founders: true } });
  // Past-chat exclusion: founders you already met are flagged and can't be added or drafted
  const met = await metSet(userId, startups.flatMap((s) => s.founders.map((f) => ({ name: f.name, firm: s.name }))));
  return NextResponse.json({
    startups: startups.map((s) => ({ ...s, founders: s.founders.map((f) => ({ ...f, met: met.has(`${s.name}|${f.name}`) })) })),
  });
}
