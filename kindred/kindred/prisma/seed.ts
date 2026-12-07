/**
 * Seeds the Indian startup + founder database and a demo account:  demo@kindred.dev / demo1234
 * Every founder also gets a contact record (Person, isSample = true) so drafts, tracker and past-chat
 * exclusion work on them. Sample founders are NEVER emailed: see src/lib/sendGuard.ts.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { STARTUPS } from "./startups";
import { scoreStartup } from "../src/lib/startupScore";

const prisma = new PrismaClient();
const li = (name: string, firm: string) => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${name} ${firm}`)}`;

async function main() {
  await prisma.person.deleteMany({ where: { isSample: true } });
  await prisma.startup.deleteMany({ where: { addedById: null } });

  let founders = 0;
  for (const s of STARTUPS) {
    const [city, country] = s.hq.split(",").map((x) => x.trim());
    const st = await prisma.startup.create({
      data: {
        name: s.name, domain: s.domain, website: `https://${s.domain}`, sector: s.sector, stage: s.stage, hq: s.hq, founded: s.founded, engLed: s.engLed,
        oneLiner: s.oneLiner, whyFit: s.whyFit, tags: JSON.stringify(s.tags), score: scoreStartup(s),
      },
    });
    for (const f of s.founders) {
      const title = f.title ?? "Co-founder";
      const person = await prisma.person.create({
        data: {
          name: f.name, role: title, firm: s.name, city, country: country ?? "India", university: f.education?.[0] ?? "", highSchool: "", hometown: "", nationality: "",
          interests: "[]", pastCompanies: JSON.stringify(f.past ?? []), email: "", linkedinUrl: li(f.name, s.name), isSample: true,
          bio: `${f.name} is a ${title.toLowerCase()} of ${s.name}: ${s.oneLiner.toLowerCase()}.`,
          experience: JSON.stringify([{ title, company: s.name, years: `${s.founded} - Present` }, ...(f.past ?? []).map((c) => ({ title: "Earlier role", company: c, years: "" }))]),
          education: JSON.stringify((f.education ?? []).map((e) => ({ school: e, degree: "", years: "" }))),
        },
      });
      await prisma.founder.create({
        data: { startupId: st.id, name: f.name, title, personId: person.id, education: JSON.stringify(f.education ?? []), pastCompanies: JSON.stringify(f.past ?? []) },
      });
      founders++;
    }
  }

  // Demo user: a generic student profile so /people is ranked on first login
  const email = "demo@kindred.dev";
  await prisma.user.deleteMany({ where: { email } });
  const u = await prisma.user.create({ data: { email, name: "Demo Student", orgName: "Delhi University", passwordHash: await bcrypt.hash("demo1234", 10), onboarded: true, timezone: "Asia/Kolkata" } });
  const facts: [string, string][] = [
    ["UNIVERSITY", "University of Delhi"], ["MAJOR", "B.Voc Software Development"], ["SKILL", "Next.js"], ["SKILL", "TypeScript"], ["SKILL", "Node.js"], ["SKILL", "Python"],
    ["INTEREST", "Fintech"], ["INTEREST", "AI"], ["INTEREST", "Open source"], ["HOMETOWN", "Delhi, India"],
    ["TARGET_SECTOR", "fintech"], ["TARGET_SECTOR", "ai"], ["TARGET_STAGE", "Series A-B"], ["TARGET_STAGE", "Series C+"], ["TARGET_CITY", "Bengaluru"], ["TARGET_CITY", "Delhi"],
  ];
  await prisma.profileFact.createMany({ data: facts.map(([type, value]) => ({ userId: u.id, type, value })) });
  console.log(`Seeded ${STARTUPS.length} startups and ${founders} founders. Demo login: ${email} / demo1234`);
}

main().finally(() => prisma.$disconnect());
