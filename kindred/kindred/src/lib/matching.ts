import { parseJson } from "./utils";

export type FactType = "UNIVERSITY" | "HIGH_SCHOOL" | "HOMETOWN" | "NATIONALITY" | "INTEREST" | "COMPANY" | "GROUP";

export interface UserFact { type: string; value: string }
export interface PersonLike {
  id: string; name: string; role: string; firm: string; city: string; country: string;
  university: string; highSchool: string; hometown: string; nationality: string;
  interests: string; pastCompanies: string; groups?: string; email: string; altEmail: string | null;
  linkedinUrl: string; bio: string; experience: string; education: string;
}
export interface Match { type: FactType; label: string; value: string; weight: number }
export interface Ranked<P extends PersonLike = PersonLike> { person: P; score: number; matches: Match[] }

// How much each kind of tie matters before rarity is applied.
const BASE: Record<FactType, number> = {
  HIGH_SCHOOL: 4, UNIVERSITY: 3, COMPANY: 2.5, HOMETOWN: 2.5, GROUP: 2.5, INTEREST: 2, NATIONALITY: 1.5,
};
const STOP = /\b(the|of|and|university|college|school|varsity|club|team|mens|womens|men|women)\b/g;

export const norm = (s: string) =>
  s.toLowerCase().replace(/['’`]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(STOP, " ").replace(/\s+/g, " ").trim();

const cityOf = (s: string) => s.split(",")[0];

type Key = { type: FactType; key: string; display: string };

function personKeys(p: PersonLike): Key[] {
  const out: Key[] = [
    { type: "UNIVERSITY", key: norm(p.university), display: p.university },
    { type: "HIGH_SCHOOL", key: norm(p.highSchool), display: p.highSchool },
    { type: "HOMETOWN", key: norm(cityOf(p.hometown)), display: cityOf(p.hometown) },
    { type: "NATIONALITY", key: norm(p.nationality), display: p.nationality },
    { type: "COMPANY", key: norm(p.firm), display: p.firm },
  ];
  for (const i of parseJson<string[]>(p.interests, [])) out.push({ type: "INTEREST", key: norm(i), display: i });
  for (const c of parseJson<string[]>(p.pastCompanies, [])) out.push({ type: "COMPANY", key: norm(c), display: c });
  for (const g of parseJson<string[]>(p.groups, [])) out.push({ type: "GROUP", key: norm(g), display: g });
  return out.filter((k) => k.key);
}

function userKeys(facts: UserFact[]): Key[] {
  const map: Record<string, FactType> = {
    UNIVERSITY: "UNIVERSITY", HIGH_SCHOOL: "HIGH_SCHOOL", HOMETOWN: "HOMETOWN",
    NATIONALITY: "NATIONALITY", INTEREST: "INTEREST", COMPANY: "COMPANY", GROUP: "GROUP",
  };
  return facts
    .filter((f) => map[f.type])
    .map((f) => {
      const t = map[f.type];
      const v = t === "HOMETOWN" ? cityOf(f.value) : f.value;
      return { type: t, key: norm(v), display: v };
    })
    .filter((k) => k.key);
}

// Interests are fuzzy ("lacrosse" vs "men's lacrosse"); everything else needs equality.
const same = (t: FactType, a: string, b: string) =>
  a === b || (t === "INTEREST" && a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a)));

export function labelFor(t: FactType, value: string) {
  switch (t) {
    case "UNIVERSITY": return "Same University";
    case "HIGH_SCHOOL": return "Same High School";
    case "HOMETOWN": return "Same Hometown";
    case "NATIONALITY": return "Same Nationality";
    case "INTEREST": return `Shared Interest: ${value}`;
    case "COMPANY": return `Past Company: ${value}`;
    case "GROUP": return `Shared Group: ${value}`;
  }
}

/**
 * Rank every person against the user's profile.
 * weight = BASE[type] * ln(1 + N / df)  where df = number of people in the directory
 * sharing that attribute. Rare ties (a small high school) outrank common ones (a huge university).
 */
export function rankPeople<P extends PersonLike>(facts: UserFact[], people: P[]): Ranked<P>[] {
  const N = Math.max(people.length, 1);
  const keysByPerson = new Map(people.map((p) => [p.id, personKeys(p)]));
  const df = new Map<string, number>();
  for (const keys of Array.from(keysByPerson.values())) {
    for (const k of Array.from(new Set(keys.map((x) => `${x.type}|${x.key}`)))) df.set(k, (df.get(k) ?? 0) + 1);
  }
  const uKeys = userKeys(facts);

  const ranked = people.map((person) => {
    const matches: Match[] = [];
    const seen = new Set<string>();
    for (const pk of keysByPerson.get(person.id) ?? []) {
      for (const uk of uKeys) {
        if (uk.type !== pk.type || !same(pk.type, uk.key, pk.key)) continue;
        const id = `${pk.type}|${pk.key}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const rarity = Math.log(1 + N / (df.get(id) ?? 1));
        matches.push({
          type: pk.type, value: pk.display, label: labelFor(pk.type, pk.display) ?? "",
          weight: Math.round(BASE[pk.type] * rarity * 100) / 100,
        });
      }
    }
    matches.sort((a, b) => b.weight - a.weight);
    return { person, matches, score: matches.reduce((s, m) => s + m.weight, 0) };
  });
  return ranked.sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name));
}

/** One natural sentence that names the exact shared tie (used by the LLM prompt and the fallback). */
export function connectionSentence(m: Match | undefined, p: PersonLike) {
  if (!m) return `I came across your profile and your work as ${p.role} at ${p.firm} stood out to me.`;
  switch (m.type) {
    case "UNIVERSITY": return `I noticed we both studied at ${m.value}, and I'd love to hear how your time there shaped your path.`;
    case "HIGH_SCHOOL": return `I saw that we both went to ${m.value}, which made me want to reach out.`;
    case "HOMETOWN": return `I noticed we're both from ${m.value} and wanted to say hello.`;
    case "NATIONALITY": return `I saw that we share a ${m.value} background and wanted to reach out.`;
    case "INTEREST": return `I noticed we share an interest in ${m.value.toLowerCase()}, which prompted me to get in touch.`;
    case "COMPANY": return `I saw that you have a ${m.value} background, which is the area I'm trying to learn more about.`;
    case "GROUP": return `I noticed we're both connected to ${m.value}, which made me want to reach out.`;
  }
}
