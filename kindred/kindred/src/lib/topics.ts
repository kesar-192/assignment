/**
 * Local, rule-based "NLP": a small keyword dictionary that maps free text (resume lines, interests, startup tags,
 * skills) to canonical topics. No model, no API, fully deterministic and explainable.
 */
export const TOPICS: Record<string, { label: string; words: string[] }> = {
  fintech: { label: "Fintech", words: ["fintech", "finance", "financial", "payments", "payment", "banking", "upi", "trading", "investing", "investment", "lending", "insurance"] },
  ai: { label: "AI", words: ["ai", "artificial intelligence", "machine learning", "ml", "llm", "llms", "nlp", "deep learning", "generative ai", "genai", "computer vision", "pytorch", "tensorflow", "langchain", "rag", "transformers"] },
  "dev tools": { label: "Developer tools", words: ["developer tools", "dev tools", "devtools", "developer experience", "sdk", "api", "apis", "cli"] },
  "open source": { label: "Open source", words: ["open source", "open-source", "opensource", "oss"] },
  edtech: { label: "Edtech", words: ["education", "edtech", "ed-tech", "learning platform", "teaching", "e-learning", "students"] },
  health: { label: "Health tech", words: ["health", "healthcare", "healthtech", "medical", "wellness", "clinic", "hospital"] },
  climate: { label: "Climate", words: ["climate", "sustainability", "clean energy", "renewable", "carbon"] },
  commerce: { label: "Commerce", words: ["e-commerce", "ecommerce", "commerce", "retail", "marketplace", "shopping", "inventory"] },
  consumer: { label: "Consumer apps", words: ["consumer", "d2c", "lifestyle", "social", "food", "gaming"] },
  mobility: { label: "Mobility", words: ["mobility", "transport", "ride", "automotive", "ev", "fleet"] },
  logistics: { label: "Logistics", words: ["logistics", "supply chain", "delivery", "routing", "warehouse"] },
  data: { label: "Data", words: ["data", "analytics", "data science", "big data", "database", "databases", "sql", "postgresql", "postgres", "mongodb", "pandas", "etl"] },
  saas: { label: "SaaS", words: ["saas", "b2b", "enterprise software", "crm", "dashboard", "dashboards"] },
  design: { label: "Design", words: ["design", "ux", "ui", "product design", "figma", "tailwind", "tailwind css"] },
  mobile: { label: "Mobile", words: ["mobile", "android", "ios", "react native", "flutter", "kotlin", "swift"] },
  web: { label: "Web", words: ["web", "frontend", "front-end", "backend", "back-end", "full stack", "full-stack", "react", "next.js", "nextjs", "node", "node.js", "nodejs", "javascript", "typescript", "express", "html", "css", "rest"] },
  careers: { label: "Careers / hiring", words: ["hiring", "careers", "jobs", "recruiting", "recruitment", "talent", "internship", "internships"] },
  infra: { label: "Infrastructure", words: ["infrastructure", "infra", "cloud", "devops", "kubernetes", "docker", "aws", "gcp", "azure", "distributed systems", "microservices", "linux"] },
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RES = Object.fromEntries(Object.entries(TOPICS).map(([k, v]) => [k, v.words.map((w) => new RegExp(`(^|[^a-z0-9])${esc(w)}($|[^a-z0-9])`, "i"))]));

/** Canonical topics a piece of text refers to, with how many distinct keywords hit. */
export function topicHits(text: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, res] of Object.entries(RES)) { const n = res.filter((r) => r.test(text)).length; if (n) out[k] = n; }
  return out;
}
export const topicsIn = (text: string) => Object.keys(topicHits(text));
export const topicLabel = (t: string) => TOPICS[t]?.label ?? t;

// Skills we can recognise anywhere in a resume (shown as editable profile facts).
export const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express", "Python", "Java", "Go", "Rust", "C++", "C#", "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis",
  "Docker", "Kubernetes", "AWS", "Git", "Tailwind CSS", "FastAPI", "Django", "Flask", "Prisma", "GraphQL", "REST", "TensorFlow", "PyTorch", "scikit-learn", "Pandas",
  "NumPy", "Figma", "Flutter", "React Native", "Kotlin", "Swift", "HTML", "CSS", "Linux", "LangChain", "Supabase", "Firebase", "Vercel", "Redux",
];
const skillRe = (s: string) => new RegExp(`(^|[^A-Za-z0-9+#.])${esc(s)}($|[^A-Za-z0-9+#])`, "i");
export const skillsIn = (text: string) => KNOWN_SKILLS.filter((s) => skillRe(s).test(text));

// Skills whose topic is not spelled out in the keyword lists above.
const SKILL_TOPICS: Record<string, string[]> = { python: ["data", "ai"], java: ["fintech", "infra"], go: ["infra"], rust: ["infra"], "c++": ["infra"], django: ["web", "data"], flask: ["web"], fastapi: ["web", "ai"], numpy: ["data", "ai"], pandas: ["data"], "scikit-learn": ["ai", "data"], redis: ["infra", "data"], mysql: ["data"], git: [], firebase: ["mobile", "web"], supabase: ["web", "data"], vercel: ["web"], redux: ["web"], graphql: ["web", "dev tools"], prisma: ["web", "data"] };
export const skillTopics = (skill: string) => Array.from(new Set([...topicsIn(skill), ...(SKILL_TOPICS[skill.toLowerCase()] ?? [])]));
