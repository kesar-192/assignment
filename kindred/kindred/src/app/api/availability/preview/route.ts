import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { openSlots } from "@/lib/availability";

/** Owner-only preview of what contacts will see. */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { tz, slots } = await openSlots(userId);
    return NextResponse.json({ tz, total: slots.length, slots: slots.slice(0, 12).map((s) => s.toISOString()) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
