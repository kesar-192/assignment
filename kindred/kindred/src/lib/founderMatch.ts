/**
 * Ranks founders against a user's profile and explains every point.
 *
 *  signal                              max   what it means
 *  shared education                     25   you and the founder studied at the same place
 *  shared past company                  20   you worked where they worked (or at their startup)
 *  interest / target-sector overlap     30   topics you care about = topics the startup works on
 *  skills fit                           12   your skills map to the startup's areas
 *  affinity group (opt-in)              20   a group you both belong to
 *  location                             10   startup is in a city you target (or your hometown)
 *  stage                                10   startup stage you prefer
 *  startup Fit Score baseline           15   0.15 x the 0-100 Fit Score
 *
 * Score is capped at 100. A reason is "genuine" if it is a real overlap between YOU and THEM; only genuine
 * reasons are ever used as the hook in a drafted email.
 */
import { skillTopics, topicLabel, topicsIn } from "./topics";

export interface Fact { type: string; value: string }
export interface Reason { type: string; label: string; text: string; sentence: string; points: number; genuine: boolean }
export interface FounderLike { name: string; education: string[]; pastCompanies: string[]; groups: string[] }
export interface StartupLike { name: string; sector: string; stage: string; hq: string; founded: number; tags: string[]; score: number; oneLiner: string }
export interface Match { score: number; reasons: Reason[] }

const STOP = /\b(the|of|and|university|college|school|institute|of technology|indian|india)\b/g;
export const norm = (s: string) => s.toLowerCase().replace(/['’`.]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(STOP, " ").replace(/\s+/g, " ").trim();
const sameOrg = (a: string, b: string) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.startsWith(y + " ") || y.startsWith(x + " ")); };
const NCR = ["delhi", "gurugram", "gurgaon", "noida", "ghaziabad", "faridabad", "new delhi"];
const city = (s: string) => norm(s.split(",")[0]);
const sameCity = (a: string, b: string) => city(a) === city(b) || (NCR.includes(city(a)) && NCR.includes(city(b)));
const vals = (facts: Fact[], ...types: string[]) => facts.filter((f) => types.includes(f.type)).map((f) => f.value);
const list = (xs: string[]) => (xs.length <= 1 ? xs[0] ?? "" : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export function matchFounder(facts: Fact[], f: FounderLike, s: StartupLike): Match {
  const reasons: Reason[] = [];
  const add = (r: Reason) => r.points > 0 && reasons.push(r);

  // 1. shared education
  for (const edu of f.education) {
    const mine = vals(facts, "UNIVERSITY").find((u) => sameOrg(u, edu));
    if (mine) add({ type: "education", label: `${edu} connection`, text: `You both studied at ${edu}.`, sentence: `I noticed we both studied at ${edu}.`, points: 25, genuine: true });
  }
  // 2. shared past company (or you worked at their startup)
  for (const co of [...f.pastCompanies, s.name]) {
    const mine = vals(facts, "COMPANY").find((c) => sameOrg(c, co));
    if (mine) add({ type: "company", label: `${co} experience`, text: co === s.name ? `You have worked at ${s.name}.` : `You both have ${co} on your résumé.`, sentence: co === s.name ? `I have worked at ${s.name} before and know the product.` : `I saw that we both have ${co} in our backgrounds.`, points: 20, genuine: true });
  }
  // 3. interest / target-sector overlap (strongest topical signal)
  const startupTopics = new Set([...s.tags.flatMap(topicsIn), ...topicsIn(s.sector)]);
  const target = new Set(vals(facts, "TARGET_SECTOR").flatMap(topicsIn));
  const interest = new Set(vals(facts, "INTEREST").flatMap(topicsIn));
  const hitTarget = Array.from(startupTopics).filter((t) => target.has(t));
  const hitInterest = Array.from(startupTopics).filter((t) => interest.has(t) && !target.has(t));
  const topical = [...hitTarget, ...hitInterest];
  if (topical.length) {
    const names = topical.map(topicLabel);
    add({
      type: "sector", label: `Interest in ${names[0]}`,
      text: `${hitTarget.length ? "You're targeting" : "You're interested in"} ${list(names)}; ${s.name} works in ${s.sector.toLowerCase()} (${s.oneLiner.toLowerCase()}).`,
      sentence: `I've been following ${s.name}'s work in ${names[0].toLowerCase()}, an area I'm keen on.`,
      points: Math.min(30, hitTarget.length * 15 + hitInterest.length * 10), genuine: true,
    });
  }
  // 4. skills fit: only skills whose own topic overlaps the startup's topics
  const skillMatches = vals(facts, "SKILL").filter((sk) => skillTopics(sk).some((t) => startupTopics.has(t)));
  if (skillMatches.length) {
    const shown = skillMatches.slice(0, 3);
    add({ type: "skill", label: `${shown[0]} + ${s.name}`, text: `Your skills (${list(shown)}) fit the kind of work ${s.name} does.`, sentence: `My background in ${list(shown)} lines up with the kind of work ${s.name} does.`, points: Math.min(12, skillMatches.length * 4), genuine: true });
  }
  // 5. opt-in affinity groups (caller only passes GROUP facts when the user turned the toggle on)
  const sharedGroups = f.groups.filter((g) => vals(facts, "GROUP").some((m) => norm(m) === norm(g)));
  if (sharedGroups.length) add({ type: "group", label: sharedGroups[0], text: `You both belong to ${list(sharedGroups)}.`, sentence: `I noticed we're both connected to ${list(sharedGroups)}.`, points: Math.min(20, sharedGroups.length * 10), genuine: true });
  // 6. location
  const cities = vals(facts, "TARGET_CITY");
  const home = vals(facts, "HOMETOWN");
  const cityHit = cities.find((c) => sameCity(c, s.hq));
  if (cityHit) add({ type: "location", label: `Based in ${s.hq.split(",")[0]}`, text: `Based in ${s.hq.split(",")[0]}, one of your target cities.`, sentence: "", points: 10, genuine: false });
  else if (home.find((h) => sameCity(h, s.hq))) add({ type: "location", label: `Based in ${s.hq.split(",")[0]}`, text: `Based in ${s.hq.split(",")[0]}, your hometown.`, sentence: "", points: 6, genuine: false });
  // 7. stage preference (default: early stages give interns more ownership)
  const stages = vals(facts, "TARGET_STAGE");
  if (stages.length ? stages.includes(s.stage) : ["Seed", "Series A-B"].includes(s.stage)) add({ type: "stage", label: s.stage, text: stages.length ? `Stage fit: ${s.stage}, as you prefer.` : `${s.stage} companies tend to give interns more ownership.`, sentence: "", points: stages.length ? 10 : 5, genuine: false });
  // 8. baseline: the transparent Startup Fit Score
  add({ type: "fit", label: `Fit ${s.score}`, text: `Startup Fit Score ${s.score}/100 (engineering-led, stage, domain, age, location).`, sentence: "", points: Math.round(s.score * 0.15), genuine: false });

  reasons.sort((a, b) => b.points - a.points);
  return { score: Math.min(100, reasons.reduce((n, r) => n + r.points, 0)), reasons };
}

/** Sentences safe to use as email hooks: genuine overlaps only, strongest first. */
export const emailHooks = (m: Match) => m.reasons.filter((r) => r.genuine && r.sentence);
