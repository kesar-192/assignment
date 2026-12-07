// Fails if anything that looks like a real API key or token is committed. Run: npm run check:secrets
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SKIP = new Set(["node_modules", ".next", ".git", "dev.db"]);
const PATTERNS = [
  [/gsk_[A-Za-z0-9]{20,}/, "Groq key"], [/hf_[A-Za-z0-9]{20,}/, "Hugging Face token"], [/sk-[A-Za-z0-9_-]{20,}/, "OpenAI/Anthropic-style key"],
  [/AIza[0-9A-Za-z_-]{30,}/, "Google API key"], [/ghp_[A-Za-z0-9]{30,}/, "GitHub token"], [/GOCSPX-[A-Za-z0-9_-]{10,}/, "Google OAuth secret"],
  [/(SECRET|TOKEN|KEY|PASS)[A-Z_]*\s*=\s*"?[A-Za-z0-9+/=_-]{24,}/, "secret-looking assignment"],
];
let bad = 0;
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (name === ".env") { console.error(`✖ ${p}: a real .env must never be committed or zipped`); bad++; continue; }
    if (!/\.(ts|tsx|js|mjs|json|md|env\.example|example|prisma|css|yml|yaml)$/.test(name) && name !== ".env.example") continue;
    const text = readFileSync(p, "utf8");
    for (const [re, label] of PATTERNS) if (re.test(text)) { console.error(`✖ ${p}: looks like a ${label}`); bad++; }
  }
})(process.cwd());
console.log(bad ? `\n${bad} problem(s) found.` : "✔ No secrets found.");
process.exit(bad ? 1 : 0);
