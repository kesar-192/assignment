/**
 * Open-source LLM access. Every provider below serves open-weight models (Llama 3 / Mistral):
 *   ollama       -> local, free, no key
 *   groq         -> hosted Llama 3 (open weights) via OpenAI-compatible API
 *   huggingface  -> HF Inference router (open weights)
 *   template     -> no model; rule-based fallback (also used if a provider call fails)
 */
const provider = () => (process.env.LLM_PROVIDER || "template").toLowerCase();
export const llmEnabled = () => provider() !== "template";

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

export async function chatJson(system: string, user: string): Promise<unknown | null> {
  const p = provider();
  const messages = [{ role: "system", content: system }, { role: "user", content: user }];
  let text = "";
  try {
    if (p === "ollama") {
      const d = await post(`${process.env.OLLAMA_BASE_URL || "http://localhost:11434"}/api/chat`, {}, {
        model: process.env.OLLAMA_MODEL || "llama3.1:8b", messages, stream: false, format: "json",
      });
      text = d.message?.content ?? "";
    } else if (p === "groq" && process.env.GROQ_API_KEY) {
      const d = await post("https://api.groq.com/openai/v1/chat/completions", { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, {
        model: process.env.GROQ_MODEL || "llama-3.1-8b-instant", messages, temperature: 0.6, response_format: { type: "json_object" },
      });
      text = d.choices?.[0]?.message?.content ?? "";
    } else if (p === "huggingface" && process.env.HF_TOKEN) {
      const d = await post("https://router.huggingface.co/v1/chat/completions", { Authorization: `Bearer ${process.env.HF_TOKEN}` }, {
        model: process.env.HF_MODEL || "meta-llama/Llama-3.1-8B-Instruct", messages, temperature: 0.6, max_tokens: 600,
      });
      text = d.choices?.[0]?.message?.content ?? "";
    } else return null;
    const m = text.match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch (e) {
    console.warn("[llm] falling back to template:", (e as Error).message);
    return null;
  }
}

export interface EmailContext {
  senderName: string; senderIntro: string; // e.g. ", a B.Voc student at University of Delhi"
  firstName: string; role: string; firm: string;
  connectionLabel: string; connectionSentence: string; otherConnections: string[];
}

const SYSTEM = `You write short, natural cold emails for students and early-career professionals asking for a 15-20 minute coffee chat.
Rules: under 120 words; warm, specific, not flattering or salesy; mention the exact shared connection given and nothing invented;
ask for a 15-20 minute call or coffee chat; if the connection is a group (faith, civic, alumni, cultural) mention it plainly and respectfully, without assumptions about beliefs or identity; do NOT include a greeting sign-off or the sender's name at the end (a signature is added separately).
Return ONLY JSON: {"subject": string, "body": string}. The body starts with "Hi <FirstName>,".`;

export async function generateEmailWithLLM(c: EmailContext): Promise<{ subject: string; body: string } | null> {
  if (!llmEnabled()) return null;
  const user = JSON.stringify({
    sender: `${c.senderName}${c.senderIntro}`, recipient: { firstName: c.firstName, role: c.role, firm: c.firm },
    primaryConnection: c.connectionLabel, connectionNote: c.connectionSentence, otherConnections: c.otherConnections.slice(0, 2),
  });
  const out = (await chatJson(SYSTEM, user)) as { subject?: string; body?: string } | null;
  if (out?.subject && out?.body) return { subject: String(out.subject).trim(), body: String(out.body).trim() };
  return null;
}

/** Optional: ask the LLM to pull structured facts out of resume text. */
export async function extractFactsWithLLM(resumeText: string): Promise<{ type: string; value: string }[] | null> {
  if (!llmEnabled()) return null;
  const out = (await chatJson(
    `Extract facts from a resume. Return ONLY JSON: {"facts":[{"type":"UNIVERSITY|MAJOR|COMPANY|ROLE|SKILL|INTEREST","value":string}]}. Use only what is written. Max 40 facts.`,
    resumeText.slice(0, 6000),
  )) as { facts?: { type: string; value: string }[] } | null;
  return Array.isArray(out?.facts) ? out!.facts! : null;
}
