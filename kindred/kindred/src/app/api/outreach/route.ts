import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const items = await prisma.outreach.findMany({
    where: { userId }, orderBy: { updatedAt: "desc" },
    include: { person: { select: { name: true, role: true, firm: true, email: true, altEmail: true } } },
  });
  return NextResponse.json({ items });
}

/** Add a person to the pipeline as NEW (no draft yet). */
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { personId } = await req.json();
  const existing = await prisma.outreach.findUnique({ where: { userId_personId: { userId, personId } } });
  if (existing) return NextResponse.json(existing);
  const person = await prisma.person.findUnique({ where: { id: personId } });
  if (!person) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const past = await prisma.pastChat.findFirst({ where: { userId, personId } });
  return NextResponse.json(await prisma.outreach.create({ data: { userId, personId, toEmail: person.email, status: past ? "COMPLETED" : "NEW" } }));
}
