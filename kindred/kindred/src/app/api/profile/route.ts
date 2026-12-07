import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const facts = await prisma.profileFact.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ user: { name: user?.name, email: user?.email, onboarded: user?.onboarded }, facts });
}

/** Saves the "background" step: hometown, high school, nationality, interests. Replaces earlier manual answers of those types. */
export async function PUT(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json();
  const rows: { type: string; value: string }[] = [];
  const city = [b.hometownCity, b.hometownCountry].map((s: string) => (s ?? "").trim()).filter(Boolean).join(", ");
  if (city) rows.push({ type: "HOMETOWN", value: city });
  if (b.highSchool?.trim()) rows.push({ type: "HIGH_SCHOOL", value: b.highSchool.trim() });
  if (b.nationality?.trim()) rows.push({ type: "NATIONALITY", value: b.nationality.trim() });
  for (const i of String(b.interests ?? "").split(/[,\n]/)) if (i.trim()) rows.push({ type: "INTEREST", value: i.trim() });
  for (const i of String(b.targetSectors ?? "").split(/[,\n]/)) if (i.trim()) rows.push({ type: "TARGET_SECTOR", value: i.trim().toLowerCase() });
  for (const i of String(b.targetCities ?? "").split(/[,\n]/)) if (i.trim()) rows.push({ type: "TARGET_CITY", value: i.trim() });
  for (const i of Array.isArray(b.targetStages) ? b.targetStages : []) if (typeof i === "string") rows.push({ type: "TARGET_STAGE", value: i });

  await prisma.$transaction([
    prisma.profileFact.deleteMany({ where: { userId, source: "manual", type: { in: ["HOMETOWN", "HIGH_SCHOOL", "NATIONALITY", "INTEREST", "TARGET_SECTOR", "TARGET_CITY", "TARGET_STAGE"] } } }),
    prisma.profileFact.createMany({ data: rows.map((r) => ({ ...r, userId, source: "manual" })) }),
    ...(b.name?.trim() ? [prisma.user.update({ where: { id: userId }, data: { name: b.name.trim() } })] : []),
    ...(b.onboarded ? [prisma.user.update({ where: { id: userId }, data: { onboarded: true } })] : []),
  ]);
  return NextResponse.json({ ok: true });
}
