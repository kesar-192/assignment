import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { rankFacts } from "@/lib/facts";
import { metSet } from "@/lib/pastChats";
import { matchFounder } from "@/lib/founderMatch";
import { parseJson } from "@/lib/utils";

/** Ranked founders for the signed-in user. Each row carries a human-readable reason for the match. */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const visibleStartups = await prisma.startup.findMany({
    where: { OR: [{ addedById: { isSet: false } }, { addedById: userId }] },
    select: { id: true },
  });

  const [facts, founders, outreach] = await Promise.all([
    rankFacts(userId), // opt-in affinity groups only count when the user turned them on
    prisma.founder.findMany({
      where: { personId: { not: null }, startupId: { in: visibleStartups.map((startup) => startup.id) } },
      include: { startup: true, person: { select: { id: true, linkedinUrl: true } } },
    }),
    prisma.outreach.findMany({ where: { userId }, select: { personId: true, status: true } }),
  ]);
  const status = new Map(outreach.map((o) => [o.personId, o.status]));
  const met = await metSet(userId, founders.map((f) => ({ id: f.personId!, name: f.name, firm: f.startup.name, linkedinUrl: f.person?.linkedinUrl })));

  const rows = founders.map((f) => {
    const s = f.startup;
    const m = matchFounder(
      facts,
      { name: f.name, education: parseJson(f.education, []), pastCompanies: parseJson(f.pastCompanies, []), groups: parseJson(f.groups, []) },
      { name: s.name, sector: s.sector, stage: s.stage, hq: s.hq, founded: s.founded, tags: parseJson(s.tags, []), score: s.score, oneLiner: s.oneLiner },
    );
    const completed = met.has(f.personId!);
    return {
      id: f.personId!, founderId: f.id, name: f.name, role: f.title, firm: s.name, sector: s.sector, stage: s.stage, hq: s.hq, fit: s.score,
      score: m.score, reasons: m.reasons.filter((r) => r.points > 0).slice(0, 3).map((r) => ({ type: r.type, text: r.text, points: r.points, genuine: r.genuine })),
      emailStatus: f.emailStatus, hasEmail: !!f.email, completed, status: completed ? "COMPLETED" : status.get(f.personId!) ?? null,
    };
  });
  rows.sort((a, b) => b.score - a.score || b.fit - a.fit || a.name.localeCompare(b.name));
  return NextResponse.json({ total: rows.length, people: rows.map((r, i) => ({ ...r, rank: i + 1 })) });
}
