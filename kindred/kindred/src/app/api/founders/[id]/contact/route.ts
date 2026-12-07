import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { metSet } from "@/lib/pastChats";

/** Add a founder to the outreach directory so ranking, drafting, sending and follow-ups all work on them. */
export async function POST(_: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const f = await prisma.founder.findUnique({ where: { id: params.id }, include: { startup: true } });
  if (!f) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!f.email || !["VERIFIED", "RISKY"].includes(f.emailStatus))
    return NextResponse.json({ error: "Find and verify an email first." }, { status: 400 });
  if ((await metSet(userId, [{ name: f.name, firm: f.startup.name }])).size)
    return NextResponse.json({ error: "You already met this founder (Past chats), so Kindred won't draft outreach to them." }, { status: 409 });
  if (f.personId) return NextResponse.json({ personId: f.personId });

  const [city, country] = f.startup.hq.split(",").map((s) => s.trim());
  const person = await prisma.person.create({
    data: {
      name: f.name, role: f.title, firm: f.startup.name, city, country: country ?? "India", university: "", highSchool: "", hometown: "", nationality: "",
      interests: "[]", pastCompanies: "[]", email: f.email, linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(f.name + " " + f.startup.name)}`,
      bio: `${f.name} is a co-founder of ${f.startup.name}: ${f.startup.oneLiner}.`,
      experience: JSON.stringify([{ title: f.title, company: f.startup.name, years: `${f.startup.founded} - Present` }]), education: "[]",
    },
  });
  await prisma.founder.update({ where: { id: f.id }, data: { personId: person.id } });
  return NextResponse.json({ personId: person.id });
}
