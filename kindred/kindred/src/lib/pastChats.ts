import { prisma } from "./prisma";

const nameKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const urlKey = (s: string) => s.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/[?#].*$/, "").replace(/\/+$/, "");

interface P { id?: string; name: string; firm: string; linkedinUrl?: string }

/**
 * Past-chat exclusion. A person is "already met" if ANY past chat matches by directory link, LinkedIn URL,
 * or normalised name (+ firm when the past chat has one). Evaluated live, so people added to the directory
 * later (e.g. a founder moved to People) are excluded too. Used by ranking, drafting, scheduling and sending.
 */
export async function metSet(userId: string, people: P[]): Promise<Set<string>> {
  const rows = await prisma.pastChat.findMany({ where: { userId } });
  const met = new Set<string>();
  if (!rows.length) return met;
  for (const p of people) {
    const key = p.id ?? `${p.firm}|${p.name}`;
    for (const r of rows) {
      const byId = !!p.id && r.personId === p.id;
      const byUrl = !!r.linkedinUrl && !!p.linkedinUrl && urlKey(r.linkedinUrl) === urlKey(p.linkedinUrl);
      const byName = nameKey(r.name) === nameKey(p.name) && (!r.firm || nameKey(r.firm) === nameKey(p.firm));
      if (byId || byUrl || byName) { met.add(key); break; }
    }
  }
  return met;
}

export async function isMet(userId: string, personId: string) {
  const p = await prisma.person.findUnique({ where: { id: personId } });
  return p ? (await metSet(userId, [p])).has(p.id) : false;
}
