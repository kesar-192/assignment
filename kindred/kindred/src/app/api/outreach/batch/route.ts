import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { scheduleBatch } from "@/lib/batch";

/** Schedule drafts as a daily batch: spread over business days, capped by the user's daily limit. Body: { ids?: string[] } */
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  return NextResponse.json(await scheduleBatch(userId, body.ids));
}
