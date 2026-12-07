import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { rankPeople } from "@/lib/matching";
import { parseJson } from "@/lib/utils";
import { rankFacts } from "@/lib/facts";
import { isMet } from "@/lib/pastChats";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [facts, people, outreach, met] = await Promise.all([
    rankFacts(userId),
    prisma.person.findMany(),
    prisma.outreach.findFirst({ where: { userId, personId: params.id }, select: { id: true, status: true } }),
    isMet(userId, params.id),
  ]);
  const r = rankPeople(facts, people).find((x) => x.person.id === params.id);
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const p = r.person;
  return NextResponse.json({
    id: p.id, name: p.name, role: p.role, firm: p.firm, location: `${p.city}, ${p.country}`, bio: p.bio, linkedinUrl: p.linkedinUrl,
    experience: parseJson(p.experience, []), education: parseJson(p.education, []), interests: parseJson(p.interests, []),
    matches: r.matches, outreach, completed: met,
  });
}
