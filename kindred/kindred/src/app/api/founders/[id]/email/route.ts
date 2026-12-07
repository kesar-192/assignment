import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { discover } from "@/lib/emailFinder";
import { limited } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Find + check a founder's email: pattern candidates, format check, DNS/MX check, optional SMTP probe
 * (EMAIL_CHECK_MODE). Nothing is ever sent to the founder. Rate-limited so it can't be used as a scanner.
 */
export async function POST(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (limited(`email:${userId}`, 40, 3600_000)) return NextResponse.json({ error: "Too many lookups this hour. Try again later." }, { status: 429 });
  const f = await prisma.founder.findFirst({ where: { id: params.id, startup: { OR: [{ addedById: null }, { addedById: userId }] } }, include: { startup: true } });
  if (!f) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const r = await discover(f.name, f.startup.domain);
  const row = await prisma.founder.update({
    where: { id: f.id },
    data: { email: r.best, emailStatus: r.status, emailCandidates: JSON.stringify({ candidates: r.candidates, checks: r.checks }) },
  });
  if (f.personId) await prisma.person.update({ where: { id: f.personId }, data: { email: r.best ?? "" } });
  return NextResponse.json({ ...row, discovery: r });
}
