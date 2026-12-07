import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { composeInitial, defaultSignature, isPastChat } from "@/lib/outreach";

export const maxDuration = 120;

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { personIds } = (await req.json()) as { personIds: string[] };
  if (!personIds?.length) return NextResponse.json({ error: "Select at least one person." }, { status: 400 });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const everyone = await prisma.person.findMany();
  const signature = await defaultSignature(user);
  const results: { personId: string; ok: boolean; reason?: string }[] = [];

  // small concurrency so a local Ollama / rate-limited API isn't flooded
  const queue = [...personIds.slice(0, 25)];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      const person = everyone.find((p) => p.id === id);
      if (!person) { results.push({ personId: id, ok: false, reason: "Not found" }); continue; }
      if (await isPastChat(userId, id)) { results.push({ personId: id, ok: false, reason: "Already contacted" }); continue; }
      const existing = await prisma.outreach.findUnique({ where: { userId_personId: { userId, personId: id } } });
      if (existing && !["NEW", "DRAFTED"].includes(existing.status)) { results.push({ personId: id, ok: false, reason: "Already in progress" }); continue; }
      const { subject, body } = await composeInitial(user, person, everyone);
      await prisma.outreach.upsert({
        where: { userId_personId: { userId, personId: id } },
        create: { userId, personId: id, subject, body, signature, toEmail: person.email, status: "DRAFTED" },
        update: { subject, body, signature, status: "DRAFTED", toEmail: existing?.toEmail || person.email },
      });
      results.push({ personId: id, ok: true });
    }
  }));
  return NextResponse.json({ results });
}
