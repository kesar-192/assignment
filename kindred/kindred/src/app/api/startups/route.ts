import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { metSet } from "@/lib/pastChats";
import { scoreStartup } from "@/lib/startupScore";
import { parseJson } from "@/lib/utils";

const visible = (userId: string) => ({ OR: [{ addedById: null }, { addedById: userId }] });
const csv = (v: unknown) => String(v ?? "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const startups = await prisma.startup.findMany({ where: visible(userId), orderBy: { score: "desc" }, include: { founders: true } });
  // Past-chat exclusion: founders you already met are flagged and never drafted to
  const met = await metSet(userId, startups.flatMap((s) => s.founders.map((f) => ({ id: f.personId ?? undefined, name: f.name, firm: s.name }))));
  return NextResponse.json({
    startups: startups.map((s) => ({
      ...s, tags: parseJson<string[]>(s.tags, []), mine: s.addedById === userId,
      founders: s.founders.map((f) => ({ ...f, education: parseJson<string[]>(f.education, []), met: met.has(f.personId ?? `${s.name}|${f.name}`) })),
    })),
  });
}

/** Add your own startup (and its founders) to the pool. Body: { name, domain, sector, stage, hq, founded, oneLiner, whyFit, tags, engLed, founders: [{ name, title?, education?, past? }] } */
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json();
  const name = String(b.name ?? "").trim().slice(0, 80);
  const domain = String(b.domain ?? "").trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
  const founders = (Array.isArray(b.founders) ? b.founders : []).filter((f: { name?: string }) => f?.name?.trim());
  if (!name || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return NextResponse.json({ error: "Enter the startup name and a valid domain like example.com." }, { status: 400 });
  if (!founders.length) return NextResponse.json({ error: "Add at least one founder." }, { status: 400 });
  if (await prisma.startup.findUnique({ where: { name } })) return NextResponse.json({ error: "A startup with that name already exists." }, { status: 409 });

  const founded = Number.isInteger(b.founded) && b.founded > 1990 && b.founded <= new Date().getFullYear() ? b.founded : new Date().getFullYear();
  const stage = ["Seed", "Series A-B", "Series C+", "Public/Profitable"].includes(b.stage) ? b.stage : "Seed";
  const hq = String(b.hq ?? "").trim().slice(0, 60) || "India";
  const sector = String(b.sector ?? "").trim().slice(0, 40) || "Other";
  const engLed = b.engLed !== false;
  const [city, country] = hq.split(",").map((x: string) => x.trim());

  const s = await prisma.startup.create({
    data: { name, domain, website: `https://${domain}`, sector, stage, hq, founded, engLed, oneLiner: String(b.oneLiner ?? "").trim().slice(0, 160), whyFit: String(b.whyFit ?? "").trim().slice(0, 300), tags: JSON.stringify(csv(b.tags).map((t) => t.toLowerCase())), score: scoreStartup({ engLed, stage, sector, founded, hq }), addedById: userId },
  });
  for (const f of founders.slice(0, 8)) {
    const fname = String(f.name).trim().slice(0, 80);
    const title = String(f.title ?? "Co-founder").trim().slice(0, 60) || "Co-founder";
    const edu = csv(f.education), past = csv(f.past);
    const person = await prisma.person.create({
      data: { name: fname, role: title, firm: name, city, country: country ?? "India", university: edu[0] ?? "", highSchool: "", hometown: "", nationality: "", interests: "[]", pastCompanies: JSON.stringify(past), email: "", linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${fname} ${name}`)}`, bio: `${fname} is a ${title.toLowerCase()} of ${name}.`, experience: JSON.stringify([{ title, company: name, years: `${founded} - Present` }]), education: JSON.stringify(edu.map((e) => ({ school: e, degree: "", years: "" }))), isSample: false },
    });
    await prisma.founder.create({ data: { startupId: s.id, name: fname, title, personId: person.id, education: JSON.stringify(edu), pastCompanies: JSON.stringify(past) } });
  }
  return NextResponse.json({ id: s.id });
}
