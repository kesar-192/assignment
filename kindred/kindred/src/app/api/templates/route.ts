import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { getAllTemplates } from "@/lib/templates";
import { TEMPLATE_KINDS } from "@/lib/constants";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ templates: await getAllTemplates(userId) });
}

export async function PUT(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { kind, subject, body } = await req.json();
  if (!(TEMPLATE_KINDS as readonly string[]).includes(kind) || !body?.trim()) return NextResponse.json({ error: "Invalid template" }, { status: 400 });
  await prisma.template.upsert({
    where: { userId_kind: { userId, kind } },
    create: { userId, kind, subject: subject ?? "", body },
    update: { subject: subject ?? "", body },
  });
  return NextResponse.json({ ok: true });
}

/** DELETE ?kind=INITIAL resets one template to its default. */
export async function DELETE(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const kind = new URL(req.url).searchParams.get("kind") ?? "";
  await prisma.template.deleteMany({ where: { userId, kind } });
  return NextResponse.json({ ok: true });
}
