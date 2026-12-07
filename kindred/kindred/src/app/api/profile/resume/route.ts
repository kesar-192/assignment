import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { extractFacts, pdfToText } from "@/lib/resume";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const file = (await req.formData()).get("resume");
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".pdf"))
    return NextResponse.json({ error: "Upload your resume as a PDF." }, { status: 400 });
  if (file.size > 5_000_000) return NextResponse.json({ error: "PDF must be under 5 MB." }, { status: 400 });

  let text = "";
  try {
    text = await pdfToText(Buffer.from(await file.arrayBuffer()));
  } catch {
    return NextResponse.json({ error: "We couldn't read that PDF. Try exporting it again from Word or Docs." }, { status: 422 });
  }
  if (text.trim().length < 40)
    return NextResponse.json({ error: "This PDF has no selectable text (it may be a scan). Export a text-based PDF." }, { status: 422 });

  const facts = await extractFacts(text);
  await prisma.$transaction([
    prisma.profileFact.deleteMany({ where: { userId, source: "resume" } }),
    prisma.profileFact.createMany({ data: facts.map((f) => ({ userId, type: f.type, value: f.value, source: "resume" })) }),
  ]);
  return NextResponse.json({ count: facts.length });
}
