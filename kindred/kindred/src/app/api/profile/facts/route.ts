import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { FACT_LABELS } from "@/lib/constants";

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { type, value } = await req.json();
  if (!FACT_LABELS[type] || type === "GROUP" || !value?.trim()) return NextResponse.json({ error: "Invalid fact" }, { status: 400 });
  const fact = await prisma.profileFact.create({ data: { userId, type, value: value.trim() } });
  return NextResponse.json(fact);
}
