/**
 * Seeds a FICTIONAL directory of 36 professionals (names, emails and profiles are invented; emails use example.com)
 * plus a demo account:  demo@kindred.dev / demo1234
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { STARTUPS } from "./startups";
import { scoreStartup } from "../src/lib/startupScore";

const prisma = new PrismaClient();

type Row = [name: string, role: string, firm: string, city: string, country: string, uni: string, hs: string, hometown: string, nationality: string, interests: string, companies: string];

const D = "University of Delhi", IITD = "IIT Delhi", DTU = "Delhi Technological University", NYU = "NYU Stern", LSE = "London School of Economics", STAN = "Stanford University",
  CMU = "Carnegie Mellon University", NUS = "National University of Singapore", BITS = "BITS Pilani", IIMA = "IIM Ahmedabad", UPENN = "University of Pennsylvania",
  BERK = "UC Berkeley", CAM = "University of Cambridge", GT = "Georgia Tech", WARW = "University of Warwick";

const ROWS: Row[] = [
  ["Aarav Mehta", "Software Engineer", "Google", "Bengaluru", "India", D, "Delhi Public School R.K. Puram", "Delhi, India", "Indian", "cricket,hackathons,photography", "Microsoft,Razorpay"],
  ["Ishita Verma", "Product Manager", "Razorpay", "Bengaluru", "India", D, "Modern School Barakhamba Road", "Delhi, India", "Indian", "classical music,chess", "Flipkart"],
  ["Rohan Kapoor", "Senior Software Engineer", "Stripe", "Singapore", "Singapore", IITD, "Delhi Public School R.K. Puram", "Delhi, India", "Indian", "open source,marathon running", "Google,Atlassian"],
  ["Meera Nair", "Data Scientist", "Flipkart", "Bengaluru", "India", DTU, "Kendriya Vidyalaya Pitampura", "Delhi, India", "Indian", "photography,hackathons", "Swiggy"],
  ["Karan Malhotra", "Engineering Manager", "Microsoft", "Hyderabad", "India", D, "St. Columba's School", "Delhi, India", "Indian", "cricket,football", "Adobe,Zomato"],
  ["Ananya Iyer", "Frontend Engineer", "Atlassian", "Sydney", "Australia", BITS, "National Public School Indiranagar", "Chennai, India", "Indian", "open source,robotics", "Zoho"],
  ["Vikram Sethi", "Full Stack Developer", "Zomato", "Gurugram", "India", D, "Delhi Public School R.K. Puram", "Delhi, India", "Indian", "hackathons,chess,cricket", "Paytm"],
  ["Sneha Reddy", "Machine Learning Engineer", "NVIDIA", "Hyderabad", "India", IITD, "Hyderabad Public School", "Hyderabad, India", "Indian", "classical music,robotics", "Samsung Research"],
  ["Arjun Bhatia", "Backend Engineer", "Swiggy", "Bengaluru", "India", DTU, "Modern School Barakhamba Road", "Delhi, India", "Indian", "football,gaming", "Razorpay"],
  ["Tanvi Gupta", "Technical Recruiter", "Google", "Gurugram", "India", D, "Springdales School Pusa Road", "Delhi, India", "Indian", "debate,photography", "Amazon"],
  ["Nikhil Rao", "Staff Engineer", "Uber", "San Francisco", "USA", BERK, "Bishop Cotton Boys' School", "Bengaluru, India", "Indian", "mountain biking,open source", "Google,Dropbox"],
  ["Priya Chaudhary", "SDE II", "Amazon", "Seattle", "USA", CMU, "Delhi Public School Vasant Kunj", "Delhi, India", "Indian", "marathon running,hackathons", "Intuit"],
  ["Daniel Reyes", "Investment Banking Associate", "Goldman Sachs", "New York", "USA", NYU, "Darien High School", "Darien, USA", "American", "lacrosse,mountain biking", "Barclays,Evercore"],
  ["Hannah Weiss", "Investment Banking Analyst", "Evercore", "New York", "USA", NYU, "Scarsdale High School", "Scarsdale, USA", "American", "lacrosse,classical music", "Morgan Stanley"],
  ["Oliver Grant", "Consultant", "McKinsey & Company", "London", "UK", LSE, "Westminster School", "London, UK", "British", "rowing,debate", "Deloitte"],
  ["Sofia Marino", "Venture Associate", "Sequoia Capital", "San Francisco", "USA", STAN, "Menlo School", "Palo Alto, USA", "American", "mountain biking,photography", "Stripe"],
  ["Wei Lin Tan", "Software Engineer", "Grab", "Singapore", "Singapore", NUS, "Raffles Institution", "Singapore, Singapore", "Singaporean", "badminton,hackathons", "Shopee"],
  ["Rahul Khanna", "Engineering Lead", "Meta", "London", "UK", IITD, "Modern School Barakhamba Road", "Delhi, India", "Indian", "cricket,photography", "Google,Twitter"],
  ["Aisha Rahman", "Product Designer", "Figma", "London", "UK", WARW, "City of London School for Girls", "London, UK", "British", "photography,classical music", "Monzo"],
  ["Siddharth Joshi", "Founder & CEO", "Kirana Labs", "Delhi", "India", D, "Delhi Public School R.K. Puram", "Delhi, India", "Indian", "cricket,chess,debate", "Flipkart,McKinsey & Company"],
  ["Neha Agarwal", "Growth Manager", "Cred", "Bengaluru", "India", IIMA, "Loreto Convent Delhi", "Delhi, India", "Indian", "debate,marathon running", "Unilever"],
  ["Jonas Becker", "Site Reliability Engineer", "Spotify", "Stockholm", "Sweden", GT, "Berlin International School", "Berlin, Germany", "German", "football,open source", "SAP"],
  ["Kavya Menon", "Software Engineer", "Shopify", "Toronto", "Canada", BITS, "Kendriya Vidyalaya Pitampura", "Delhi, India", "Indian", "robotics,classical music", "Thoughtworks"],
  ["Ethan Brooks", "Software Engineer", "Netflix", "Los Angeles", "USA", CMU, "Darien High School", "Darien, USA", "American", "lacrosse,hackathons", "Apple"],
  ["Yash Oberoi", "Associate Product Manager", "Google", "Mountain View", "USA", D, "St. Columba's School", "Delhi, India", "Indian", "cricket,photography,hackathons", "Zomato"],
  ["Divya Pillai", "Cloud Engineer", "Microsoft", "Bengaluru", "India", DTU, "Delhi Public School R.K. Puram", "Delhi, India", "Indian", "classical music,football", "IBM"],
  ["Marcus Lee", "Quant Researcher", "Jane Street", "New York", "USA", UPENN, "Phillips Exeter Academy", "Boston, USA", "American", "chess,mountain biking", "Citadel"],
  ["Pooja Sharma", "Technical Program Manager", "Adobe", "Noida", "India", D, "Springdales School Pusa Road", "Delhi, India", "Indian", "debate,classical music", "Oracle"],
  ["Lucas Moreau", "Data Engineer", "Datadog", "Paris", "France", CAM, "Lycee Louis-le-Grand", "Paris, France", "French", "rowing,football", "Criteo"],
  ["Anjali Desai", "Senior Designer", "Canva", "Sydney", "Australia", NUS, "Singapore American School", "Mumbai, India", "Indian", "photography,marathon running", "Atlassian"],
  ["Harsh Vardhan", "Recruiting Lead", "Razorpay", "Bengaluru", "India", IIMA, "Modern School Barakhamba Road", "Delhi, India", "Indian", "cricket,debate", "Cred"],
  ["Maya Krishnan", "AI Researcher", "Hugging Face", "Paris", "France", IITD, "Delhi Public School Vasant Kunj", "Delhi, India", "Indian", "open source,chess,classical music", "Mila"],
  ["Tom Hughes", "Software Engineer", "Monzo", "London", "UK", WARW, "Eton College", "Windsor, UK", "British", "rowing,football", "Revolut"],
  ["Ritika Bansal", "Full Stack Engineer", "Postman", "Bengaluru", "India", D, "Delhi Public School R.K. Puram", "Delhi, India", "Indian", "hackathons,open source,chess", "Freshworks"],
  ["Samir Qureshi", "Staff Product Manager", "Uber", "Amsterdam", "Netherlands", IITD, "St. Xavier's Collegiate School", "Kolkata, India", "Indian", "cricket,mountain biking", "Ola"],
];

// Optional affinity groups (only used for matching when a user opts in on /settings/account)
const GROUPS: Record<string, string[]> = {
  "Aarav Mehta": ["Rotary Club"], "Ishita Verma": ["Bengali Cultural Association"], "Rohan Kapoor": ["IIT Delhi Alumni Association"],
  "Karan Malhotra": ["Rotary Club", "Interfaith Youth Network"], "Vikram Sethi": ["Young Indians (CII)"], "Sneha Reddy": ["IIT Delhi Alumni Association"],
  "Tanvi Gupta": ["Teach For India Alumni"], "Rahul Khanna": ["IIT Delhi Alumni Association", "Interfaith Youth Network"], "Siddharth Joshi": ["Young Indians (CII)", "Rotary Club"],
  "Neha Agarwal": ["Teach For India Alumni"], "Kavya Menon": ["Tamil Sangam"], "Divya Pillai": ["Tamil Sangam"], "Maya Krishnan": ["IIT Delhi Alumni Association", "Tamil Sangam"],
  "Pooja Sharma": ["Bengali Cultural Association"], "Harsh Vardhan": ["Young Indians (CII)"], "Samir Qureshi": ["Interfaith Youth Network", "IIT Delhi Alumni Association"],
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "");

async function main() {
  await prisma.person.deleteMany();
  for (const [i, r] of ROWS.entries()) {
    const [name, role, firm, city, country, uni, hs, hometown, nationality, interests, companies] = r;
    const cos = companies.split(",");
    const first = name.split(" ")[0].toLowerCase();
    await prisma.person.create({
      data: {
        name, role, firm, city, country, university: uni, highSchool: hs, hometown, nationality,
        interests: JSON.stringify(interests.split(",")), pastCompanies: JSON.stringify(cos), groups: JSON.stringify(GROUPS[name] ?? []),
        email: `${slug(name)}@example.com`, altEmail: i % 3 === 0 ? `${first}@alt.example.com` : null,
        linkedinUrl: `https://www.linkedin.com/in/${slug(name).replace(/\./g, "-")}`,
        bio: `${name} is a ${role} at ${firm} based in ${city}. They studied at ${uni} and previously worked at ${cos.join(" and ")}. Outside work: ${interests.split(",").join(", ")}.`,
        experience: JSON.stringify([{ title: role, company: firm, years: "2023 - Present" }, ...cos.map((c, j) => ({ title: "Previous role", company: c, years: `${2019 + j * 2} - ${2021 + j * 2}` }))]),
        education: JSON.stringify([{ school: uni, degree: "Bachelor's degree", years: "2015 - 2019" }, { school: hs, degree: "High school", years: "2013 - 2015" }]),
      },
    });
  }

  // Indian startup database + founders (emails are found/verified on demand, never stored in the seed)
  await prisma.startup.deleteMany();
  for (const [name, domain, sector, stage, hq, founded, engLed, oneLiner, founders] of STARTUPS) {
    await prisma.startup.create({
      data: {
        name, domain, website: `https://${domain}`, sector, stage, hq, founded, engLed, oneLiner,
        score: scoreStartup({ engLed, stage, sector, founded, hq }),
        founders: { create: founders.map((n, i) => ({ name: n, title: i === 0 ? "Co-founder" : "Co-founder" })) },
      },
    });
  }

  // Demo user with a ready profile so /people is ranked on first login
  const email = "demo@kindred.dev";
  await prisma.user.deleteMany({ where: { email } });
  const u = await prisma.user.create({ data: { email, name: "Demo Student", passwordHash: await bcrypt.hash("demo1234", 10), onboarded: true } });
  const facts: [string, string][] = [
    ["UNIVERSITY", D], ["MAJOR", "B.Voc Software Development"], ["HIGH_SCHOOL", "Delhi Public School R.K. Puram"], ["HOMETOWN", "Delhi, India"],
    ["NATIONALITY", "Indian"], ["INTEREST", "Cricket"], ["INTEREST", "Hackathons"], ["INTEREST", "Photography"], ["SKILL", "Next.js"],
  ];
  await prisma.profileFact.createMany({ data: facts.map(([type, value]) => ({ userId: u.id, type, value })) });
  console.log(`Seeded ${ROWS.length} people and ${STARTUPS.length} startups. Demo login: ${email} / demo1234`);
}

main().finally(() => prisma.$disconnect());
