import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

/** Delete a startup you added. The curated sample startups can't be deleted. */
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const s = await prisma.startup.findFirst({ where: { id: params.id, addedById: userId }, include: { founders: true } });
  if (!s) return NextResponse.json({ error: "You can only delete startups you added." }, { status: 404 });
  await prisma.person.deleteMany({ where: { id: { in: s.founders.map((f) => f.personId).filter((x): x is string => !!x) } } });
  await prisma.startup.delete({ where: { id: s.id } });
  return NextResponse.json({ ok: true });
}
