import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const { name, email, password } = await req.json();
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email ?? "") || (password ?? "").length < 8)
    return NextResponse.json({ error: "Enter your name, a valid email and a password of at least 8 characters." }, { status: 400 });
  const e = email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email: e } }))
    return NextResponse.json({ error: "An account with this email already exists. Sign in instead." }, { status: 409 });
  await prisma.user.create({ data: { name: name.trim(), email: e, passwordHash: await bcrypt.hash(password, 10) } });
  return NextResponse.json({ ok: true });
}
