import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

const csv = (v: unknown) => String(v ?? "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

/** Add a founder to a startup you added. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const s = await prisma.startup.findFirst({ where: { id: params.id, addedById: userId } });
  if (!s) return NextResponse.json({ error: "You can only add founders to startups you added." }, { status: 404 });
  const b = await req.json();
  const name = String(b.name ?? "").trim().slice(0, 80);
  if (!name) return NextResponse.json({ error: "Enter the founder's name." }, { status: 400 });
  const title = String(b.title ?? "Co-founder").trim().slice(0, 60) || "Co-founder";
  const edu = csv(b.education), past = csv(b.past);
  const [city, country] = s.hq.split(",").map((x) => x.trim());
  const person = await prisma.person.create({
    data: { name, role: title, firm: s.name, city, country: country ?? "India", university: edu[0] ?? "", highSchool: "", hometown: "", nationality: "", interests: "[]", pastCompanies: JSON.stringify(past), email: "", linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${name} ${s.name}`)}`, bio: `${name} is a ${title.toLowerCase()} of ${s.name}.`, experience: JSON.stringify([{ title, company: s.name, years: `${s.founded} - Present` }]), education: JSON.stringify(edu.map((e) => ({ school: e, degree: "", years: "" }))), isSample: false },
  });
  const f = await prisma.founder.create({ data: { startupId: s.id, name, title, personId: person.id, education: JSON.stringify(edu), pastCompanies: JSON.stringify(past) } });
  return NextResponse.json({ id: f.id });
}
