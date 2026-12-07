import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { rankFacts } from "@/lib/facts";
import { isMet } from "@/lib/pastChats";
import { matchFounder } from "@/lib/founderMatch";
import { explainStartup } from "@/lib/startupScore";
import { parseJson } from "@/lib/utils";

/** Profile view for one founder (id = contact id): who they are, the company, and exactly how you overlap. */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const f = await prisma.founder.findFirst({ where: { personId: params.id }, include: { startup: true, person: true } });
  if (!f || (f.startup.addedById && f.startup.addedById !== userId)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [facts, outreach, met] = await Promise.all([
    rankFacts(userId),
    prisma.outreach.findFirst({ where: { userId, personId: params.id }, select: { id: true, status: true, notes: true, nextStep: true } }),
    isMet(userId, params.id),
  ]);
  const s = f.startup;
  const education: string[] = parseJson(f.education, []);
  const past: string[] = parseJson(f.pastCompanies, []);
  const tags: string[] = parseJson(s.tags, []);
  const m = matchFounder(facts, { name: f.name, education, pastCompanies: past, groups: parseJson(f.groups, []) }, { name: s.name, sector: s.sector, stage: s.stage, hq: s.hq, founded: s.founded, tags, score: s.score, oneLiner: s.oneLiner });
  const stored = parseJson<{ candidates?: unknown[] } | unknown[]>(f.emailCandidates, []);

  return NextResponse.json({
    id: params.id, founderId: f.id, name: f.name, role: f.title, bio: f.bio || f.person?.bio || "", linkedinUrl: f.person?.linkedinUrl ?? "",
    education, pastCompanies: past,
    startup: { name: s.name, website: s.website, oneLiner: s.oneLiner, whyFit: s.whyFit, sector: s.sector, stage: s.stage, hq: s.hq, founded: s.founded, tags, fit: s.score, fitBreakdown: explainStartup({ engLed: s.engLed, stage: s.stage, sector: s.sector, founded: s.founded, hq: s.hq }) },
    match: m, email: { address: f.email, status: f.emailStatus, candidates: Array.isArray(stored) ? stored : stored.candidates ?? [] },
    outreach, completed: met,
  });
}
