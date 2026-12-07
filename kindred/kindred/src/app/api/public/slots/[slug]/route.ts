import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { openSlots } from "@/lib/availability";
import { limited } from "@/lib/rateLimit";
import { senderName } from "@/lib/sender";

/** Public: only open, conflict-free start times. No calendar details are ever returned. */
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (limited(`slots:${ip}`, 60, 3600_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const u = await prisma.user.findUnique({ where: { bookingSlug: params.slug }, select: { id: true, name: true, displayName: true, deactivatedAt: true } });
  if (!u || u.deactivatedAt) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const { tz, slots } = await openSlots(u.id);
    return NextResponse.json({ name: senderName(u), tz, slots: slots.slice(0, 80).map((s) => s.toISOString()) });
  } catch {
    return NextResponse.json({ name: senderName(u), tz: "UTC", slots: [], note: "Availability is temporarily unavailable." });
  }
}
