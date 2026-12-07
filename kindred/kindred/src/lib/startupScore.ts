/**
 * "Would I want to work here?" rubric, 0-100. Transparent on purpose: every point is explainable in the methodology doc.
 *  - Engineering-led product (founders technical / product is software)        +30
 *  - Stage where an intern can own real work: Seed/Series A-B 25, C+ 18, public/profitable 12
 *  - Hard problem domains (AI, fintech infra, dev tools, climate, health)       +20
 *  - Founded 2012+ (young enough to still move fast)                            +10
 *  - India HQ (timezone, in-person founder access)                              +15
 */
export function scoreStartup(s: { engLed: boolean; stage: string; sector: string; founded: number; hq: string }) {
  let n = 0;
  if (s.engLed) n += 30;
  n += s.stage === "Seed" || s.stage === "Series A-B" ? 25 : s.stage === "Series C+" ? 18 : 12;
  if (/ai|fintech infra|dev tools|climate|health|data|infra/i.test(s.sector)) n += 20;
  if (s.founded >= 2012) n += 10;
  if (/india|bengaluru|mumbai|delhi|gurugram|noida|hyderabad|pune|chennai/i.test(s.hq)) n += 15;
  return Math.min(n, 100);
}

/** Same rubric as scoreStartup, itemised so the UI can show exactly where each point came from. */
export function explainStartup(s: { engLed: boolean; stage: string; sector: string; founded: number; hq: string }) {
  const parts: { label: string; points: number; max: number }[] = [
    { label: "Engineering-led product", points: s.engLed ? 30 : 0, max: 30 },
    { label: `Stage (${s.stage})`, points: s.stage === "Seed" || s.stage === "Series A-B" ? 25 : s.stage === "Series C+" ? 18 : 12, max: 25 },
    { label: "Hard problem domain", points: /ai|fintech infra|dev tools|climate|health|data|infra/i.test(s.sector) ? 20 : 0, max: 20 },
    { label: "Founded 2012 or later", points: s.founded >= 2012 ? 10 : 0, max: 10 },
    { label: "India-based", points: /india|bengaluru|mumbai|delhi|gurugram|noida|hyderabad|pune|chennai/i.test(s.hq) ? 15 : 0, max: 15 },
  ];
  return parts;
}
