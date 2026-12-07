import { NextResponse } from "next/server";
import { tick } from "@/lib/outreach";

/** For serverless hosts without a long-running process: hit this every minute with x-cron-secret. */
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("x-cron-secret") !== process.env.CRON_SECRET)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await tick());
}
