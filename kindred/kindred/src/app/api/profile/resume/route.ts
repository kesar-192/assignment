import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { extractFacts, fileToText } from "@/lib/resume";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const file = (await req.formData()).get("resume");
  if (!(file instanceof File) || !/\.(pdf|docx|txt|md)$/i.test(file.name))
    return NextResponse.json({ error: "Upload your resume as a PDF, DOCX or TXT file." }, { status: 400 });
  if (file.size > 5_000_000) return NextResponse.json({ error: "The file must be under 5 MB." }, { status: 400 });

  let text = "";
  try {
    text = await fileToText(file);
  } catch {
    return NextResponse.json({ error: "We couldn\'t read that file. Try exporting it again as a PDF, or save it as plain text." }, { status: 422 });
  }
  if (text.trim().length < 40)
    return NextResponse.json({ error: "This file has no readable text (a scanned PDF?). Export a text-based PDF or use a .txt file." }, { status: 422 });

  const facts = await extractFacts(text);
  await prisma.$transaction([
    prisma.profileFact.deleteMany({ where: { userId, source: "resume" } }),
    prisma.profileFact.createMany({ data: facts.map((f) => ({ userId, type: f.type, value: f.value, source: "resume" })) }),
  ]);
  return NextResponse.json({ count: facts.length });
}
