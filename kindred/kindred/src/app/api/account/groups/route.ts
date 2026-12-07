import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

const CATEGORIES = ["faith", "civic", "alumni", "cultural"];

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { affinityEnabled: true } });
  if (!u.affinityEnabled) return NextResponse.json({ error: "Turn on group matching first." }, { status: 409 });
  const { name, category } = await req.json();
  if (!name?.trim() || !CATEGORIES.includes(category)) return NextResponse.json({ error: "Choose a category and enter a group name." }, { status: 400 });
  const g = await prisma.profileFact.create({ data: { userId, type: "GROUP", value: name.trim().slice(0, 80), source: `group:${category}` } });
  return NextResponse.json({ id: g.id });
}

export async function DELETE(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  await prisma.profileFact.deleteMany({ where: { userId, type: "GROUP", ...(id ? { id } : {}) } });
  return NextResponse.json({ ok: true });
}
