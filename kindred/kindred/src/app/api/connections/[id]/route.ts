import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { revoke } from "@/lib/connections";

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const a = await prisma.connectedAccount.findFirst({ where: { id: params.id, userId } });
  if (a) { await revoke(a); await prisma.connectedAccount.delete({ where: { id: a.id } }); }
  return NextResponse.json({ ok: true });
}
