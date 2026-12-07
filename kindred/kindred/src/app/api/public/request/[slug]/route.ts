import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { openSlots } from "@/lib/availability";
import { limited } from "@/lib/rateLimit";
import { sendMail } from "@/lib/mailer";

/** Public: a contact asks for one of the open slots. The owner gets an email and replies to confirm. */
export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (limited(`req:${ip}`, 5, 3600_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const { name, email, slot, note } = await req.json();
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email ?? "") || !slot) return NextResponse.json({ error: "Enter your name, a valid email and pick a time." }, { status: 400 });
  const u = await prisma.user.findUnique({ where: { bookingSlug: params.slug } });
  if (!u || u.deactivatedAt) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { slots } = await openSlots(u.id).catch(() => ({ slots: [] as Date[] }));
  const when = new Date(slot);
  if (!slots.some((s) => +s === +when)) return NextResponse.json({ error: "That time was just taken. Pick another." }, { status: 409 });
  await sendMail({
    to: u.email, replyTo: email, subject: `Meeting request from ${name.trim()}`,
    text: `${name.trim()} <${email}> asked for ${when.toUTCString()}.\n\n${String(note ?? "").slice(0, 500)}\n\nReply to this email to confirm.`,
  });
  return NextResponse.json({ ok: true });
}
