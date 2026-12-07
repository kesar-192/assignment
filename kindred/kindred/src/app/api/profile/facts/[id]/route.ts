import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { value } = await req.json();
  if (!value?.trim()) return NextResponse.json({ error: "Value required" }, { status: 400 });
  await prisma.profileFact.updateMany({ where: { id: params.id, userId }, data: { value: value.trim() } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.profileFact.deleteMany({ where: { id: params.id, userId } });
  return NextResponse.json({ ok: true });
}
