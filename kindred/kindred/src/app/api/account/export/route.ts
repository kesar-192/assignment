import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { runExportJob } from "@/lib/export";

/** POST = "Prepare data file". Reuses a job requested in the last 10 minutes to stop repeated heavy exports. */
export async function POST() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const recent = await prisma.exportJob.findFirst({ where: { userId, status: { in: ["PENDING", "BUILDING", "READY"] }, createdAt: { gt: new Date(Date.now() - 600_000) } }, orderBy: { createdAt: "desc" } });
  const job = recent ?? (await prisma.exportJob.create({ data: { userId } }));
  void runExportJob(job.id); // runs in the background; the status call below also finishes it if the process was recycled
  return NextResponse.json({ id: job.id, status: job.status });
}

/** GET = "Check status" for the latest job. */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let job = await prisma.exportJob.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, createdAt: true, completedAt: true, expiresAt: true, error: true } });
  if (!job) return NextResponse.json({ job: null });
  if (job.status === "PENDING") { await runExportJob(job.id); job = (await prisma.exportJob.findUnique({ where: { id: job.id }, select: { id: true, status: true, createdAt: true, completedAt: true, expiresAt: true, error: true } }))!; }
  if (job.status === "READY" && job.expiresAt && job.expiresAt < new Date()) {
    await prisma.exportJob.update({ where: { id: job.id }, data: { status: "EXPIRED", data: null } });
    job = { ...job, status: "EXPIRED" };
  }
  return NextResponse.json({ job });
}
