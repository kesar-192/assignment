import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { validTz } from "@/lib/utils";

/** Replaces the weekly hours. Body: { timezone, slots: [{ weekday 0-6 (Sun=0), startMin, endMin }] } */
export async function PUT(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { timezone, slots } = (await req.json()) as { timezone: string; slots: { weekday: number; startMin: number; endMin: number }[] };
  if (!validTz(timezone)) return NextResponse.json({ error: "Unknown timezone." }, { status: 400 });
  const ok = Array.isArray(slots) && slots.length <= 14 && slots.every((s) => Number.isInteger(s.weekday) && s.weekday >= 0 && s.weekday <= 6 && Number.isInteger(s.startMin) && Number.isInteger(s.endMin) && s.startMin >= 0 && s.endMin <= 1440 && s.startMin < s.endMin);
  if (!ok) return NextResponse.json({ error: "Each day needs a start time before its end time." }, { status: 400 });
  await prisma.$transaction([
    prisma.availabilitySlot.deleteMany({ where: { userId } }),
    prisma.availabilitySlot.createMany({ data: slots.map((s) => ({ ...s, userId })) }),
    prisma.user.update({ where: { id: userId }, data: { timezone } }),
  ]);
  return NextResponse.json({ ok: true });
}
