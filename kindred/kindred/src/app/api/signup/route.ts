import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body || typeof body !== "object")
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8)
    return NextResponse.json({ error: "Enter your name, a valid email and a password of at least 8 characters." }, { status: 400 });

  try {
    if (await prisma.user.findUnique({ where: { email } }))
      return NextResponse.json({ error: "An account with this email already exists. Sign in instead." }, { status: 409 });

    await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 10) } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002")
      return NextResponse.json({ error: "An account with this email already exists. Sign in instead." }, { status: 409 });

    const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "UNKNOWN";
    console.error(`[signup] database operation failed (${code})`);
    return NextResponse.json({ error: "Signup is temporarily unavailable. Please try again shortly." }, { status: 503 });
  }
}
