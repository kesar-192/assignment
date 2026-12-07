import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { rankPeople } from "@/lib/matching";
import { rankFacts } from "@/lib/facts";
import { metSet } from "@/lib/pastChats";

export async function GET(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").toLowerCase();

  const [facts, people, outreach] = await Promise.all([
    rankFacts(userId), // affinity groups only count if the user opted in
    prisma.person.findMany(),
    prisma.outreach.findMany({ where: { userId }, select: { personId: true, status: true } }),
  ]);
  const pastIds = await metSet(userId, people); // everyone already met (Past chats), however they were imported
  const status = new Map(outreach.map((o) => [o.personId, o.status]));

  let ranked = rankPeople(facts, people).map((r, i) => ({ r, rank: i + 1 })); // rank is global, filter keeps it
  if (q) ranked = ranked.filter(({ r }) => `${r.person.name} ${r.person.firm} ${r.person.role} ${r.person.city}`.toLowerCase().includes(q));

  return NextResponse.json({
    total: people.length,
    people: ranked.map(({ r, rank }) => ({
      id: r.person.id, rank, name: r.person.name, role: r.person.role, firm: r.person.firm,
      location: `${r.person.city}, ${r.person.country}`, university: r.person.university,
      score: Math.round(r.score * 10) / 10, topLabel: r.matches[0]?.label ?? null, extra: Math.max(r.matches.length - 1, 0),
      completed: pastIds.has(r.person.id), status: pastIds.has(r.person.id) ? "COMPLETED" : status.get(r.person.id) ?? null,
    })),
  });
}
