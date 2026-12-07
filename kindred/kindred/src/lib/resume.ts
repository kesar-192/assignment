import { extractFactsWithLLM } from "./llm";
import { skillsIn, topicHits, topicLabel } from "./topics";

export interface ExtractedFact { type: string; value: string }

export async function pdfToText(buf: Buffer): Promise<string> {
  // import the inner file: pdf-parse's index.js runs a debug routine when required from ESM bundles
  const pdf = (await import("pdf-parse/lib/pdf-parse.js")).default as (b: Buffer) => Promise<{ text: string }>;
  return (await pdf(buf)).text;
}

const SECTION: [RegExp, string][] = [
  [/^(education|academics|academic background)\b/i, "edu"],
  [/^(work |professional )?(experience|employment|internships?)\b/i, "exp"],
  [/^(technical )?skills\b/i, "skills"],
  [/^(activities|extracurriculars?|leadership|interests|clubs|volunteer\w*|hobbies)\b/i, "act"],
  [/^(projects?|certifications?|awards?|summary|objective|achievements?)\b/i, "other"],
];
const EDU = /(university|college|institute|iit\b|iim\b|polytechnic|school of)/i;
const DEGREE = /\b(b\.?\s?tech|b\.?\s?sc|b\.?\s?voc|b\.?\s?com|b\.?\s?a\b|b\.?\s?e\b|bachelor[^,|\n]*|master[^,|\n]*|m\.?\s?tech|m\.?\s?sc|mba|bba|bca|mca)\b[^,|\n]*/i;
const ROLE = /(intern|engineer|developer|analyst|manager|associate|consultant|lead|founder|designer|researcher|assistant|executive|trainee)/i;
const DATE = /((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?\b(19|20)\d{2}\b|present/i;

const clean = (s: string) => s.replace(/^[\s•·▪●*\-–—]+/, "").replace(new RegExp(DATE.source, "gi"), "").replace(/[()|,–—\s-]+$/, "").replace(/\s+/g, " ").trim();

export function heuristicExtract(text: string): ExtractedFact[] {
  const out: ExtractedFact[] = [];
  const add = (type: string, value: string) => {
    value = clean(value);
    if (value.length < 2 || value.length > 80) return;
    if (!out.some((f) => f.type === type && f.value.toLowerCase() === value.toLowerCase())) out.push({ type, value });
  };
  let section = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const head = SECTION.find(([re]) => re.test(line) && line.length < 40);
    if (head) { section = head[1]; continue; }
    if (section === "edu") {
      const seg = line.split(/\s*[|,–—]\s+|\s+-\s+/).find((s) => EDU.test(s));
      if (seg) add("UNIVERSITY", seg);
      const deg = line.match(DEGREE);
      if (deg) add("MAJOR", deg[0]);
    } else if (section === "exp") {
      const parts = line.split(/\s*(?:\||—|–|,|\bat\b|@)\s*/).map(clean).filter(Boolean);
      if (parts.length >= 2 && !/^[•·▪●*-]/.test(line)) {
        const role = parts.find((p) => ROLE.test(p));
        const co = parts.find((p) => p !== role && !ROLE.test(p) && /^[A-Z0-9]/.test(p) && p.split(" ").length <= 5);
        if (role) add("ROLE", role);
        if (co) add("COMPANY", co);
      }
    } else if (section === "skills") {
      for (const s of line.replace(/^[^:]{2,30}:/, "").split(/[,|•·;]/)) add("SKILL", s);
    } else if (section === "act" && line.length < 70) add("INTEREST", line);
  }
  return out.slice(0, 60);
}

/** PDF, DOCX, TXT or MD to plain text. All parsers are free, open-source and run locally. */
export async function fileToText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  if (name.endsWith(".pdf")) return pdfToText(buf);
  if (name.endsWith(".docx")) {
    const mod = await import("mammoth");
    const extract = mod.extractRawText ?? (mod as unknown as { default: typeof mod }).default.extractRawText;
    return (await extract({ buffer: buf })).value;
  }
  if (/\.(txt|md)$/.test(name)) return buf.toString("utf8");
  throw new Error("unsupported");
}

// Interests we are willing to infer from a résumé (skills-like topics are left to the skills list).
const INFERABLE = ["ai", "fintech", "edtech", "health", "climate", "commerce", "consumer", "mobility", "logistics", "careers", "open source", "dev tools"];

/** Rule-based enrichment: skills spotted anywhere in the text, and interests implied by 2+ distinct keywords. */
export function enrich(text: string, have: ExtractedFact[]): ExtractedFact[] {
  const out = [...have];
  const has = (t: string, v: string) => out.some((f) => f.type === t && f.value.toLowerCase() === v.toLowerCase());
  for (const sk of skillsIn(text)) if (!has("SKILL", sk)) out.push({ type: "SKILL", value: sk });
  for (const [topic, n] of Object.entries(topicHits(text))) if (n >= 2 && INFERABLE.includes(topic) && !has("INTEREST", topicLabel(topic))) out.push({ type: "INTEREST", value: topicLabel(topic) });
  return out;
}

export async function extractFacts(text: string): Promise<ExtractedFact[]> {
  const valid = new Set(["UNIVERSITY", "MAJOR", "COMPANY", "ROLE", "SKILL", "INTEREST"]);
  const llm = await extractFactsWithLLM(text); // optional open-source model; null when LLM_PROVIDER=template
  const base = llm && llm.length ? llm.filter((f) => valid.has(f.type) && f.value) : heuristicExtract(text);
  return enrich(text, base).slice(0, 80);
}
