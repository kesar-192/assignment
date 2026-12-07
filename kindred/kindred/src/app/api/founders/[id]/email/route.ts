import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { findAndVerify } from "@/lib/emailFinder";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Generate pattern candidates for this founder, verify via MX + SMTP probe, store the best result. */
export async function POST(_: Request, { params }: { params: { id: string } }) {
  if (!(await getUserId())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const f = await prisma.founder.findUnique({ where: { id: params.id }, include: { startup: true } });
  if (!f) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const r = await findAndVerify(f.name, f.startup.domain);
  const row = await prisma.founder.update({
    where: { id: f.id },
    data: { email: r.best, emailStatus: r.status, emailCandidates: JSON.stringify(r.candidates) },
  });
  return NextResponse.json(row);
}
