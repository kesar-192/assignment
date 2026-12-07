import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

const nameKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const urlKey = (s: string) => s.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/[?#].*$/, "").replace(/\/+$/, "");

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ items: await prisma.pastChat.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }) });
}

/**
 * Body: { entries: { name, firm?, linkedinUrl? }[] }  (client parses pasted names / CSV into entries)
 * 1. match each entry to a directory person (LinkedIn URL first, then name, firm to disambiguate)
 * 2. matched people become Completed: scheduled drafts go back to Drafts, in-flight outreach is marked Completed
 */
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { entries } = (await req.json()) as { entries: { name?: string; firm?: string; linkedinUrl?: string }[] };
  const people = await prisma.person.findMany();
  let matched = 0, moved = 0;

  for (const e of (entries ?? []).slice(0, 2000)) {
    const name = (e.name ?? "").trim();
    if (!name && !e.linkedinUrl) continue;
    let hit = e.linkedinUrl ? people.find((p) => urlKey(p.linkedinUrl) === urlKey(e.linkedinUrl!)) : undefined;
    if (!hit && name) {
      let c = people.filter((p) => nameKey(p.name) === nameKey(name));
      if (c.length > 1 && e.firm) c = c.filter((p) => nameKey(p.firm) === nameKey(e.firm!));
      if (c.length === 1) hit = c[0];
    }
    await prisma.pastChat.create({ data: { userId, name: name || hit?.name || "Unknown", firm: e.firm || null, linkedinUrl: e.linkedinUrl || null, personId: hit?.id ?? null } });
    if (!hit) continue;
    matched++;
    const o = await prisma.outreach.findUnique({ where: { userId_personId: { userId, personId: hit.id } } });
    if (!o) await prisma.outreach.create({ data: { userId, personId: hit.id, toEmail: hit.email, status: "COMPLETED" } });
    else if (o.status === "SCHEDULED") { await prisma.outreach.update({ where: { id: o.id }, data: { status: "DRAFTED", scheduledAt: null } }); moved++; }
    else if (o.status !== "COMPLETED") await prisma.outreach.update({ where: { id: o.id }, data: { status: "COMPLETED", nextFollowUpAt: null, scheduledAt: null } });
  }
  return NextResponse.json({ total: entries?.length ?? 0, matched, scheduledMovedToDrafts: moved });
}
