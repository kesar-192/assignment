import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const job = await prisma.exportJob.findFirst({ where: { id: params.id, userId } });
  if (!job || job.status !== "READY" || !job.data || (job.expiresAt && job.expiresAt < new Date()))
    return NextResponse.json({ error: "This file isn't ready or has expired. Prepare a new one." }, { status: 404 });
  return new NextResponse(job.data, {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="kindred-data-${new Date().toISOString().slice(0, 10)}.json"`, "Cache-Control": "no-store" },
  });
}
