/**
 * Open-source founder email finder. No paid APIs.
 *  1. Generate candidates from common patterns (first@, first.last@, flast@ ...)
 *  2. Syntax + MX lookup (dns)           -> domain can receive mail at all?
 *  3. Catch-all probe (random mailbox)   -> if the server accepts anything, results are only RISKY
 *  4. SMTP RCPT TO probe per candidate   -> mailbox exists? (never sends a message)
 *
 * Caveats: many ISPs/clouds block outbound port 25; Google Workspace and Microsoft 365 often hide mailbox
 * existence. In those cases candidates stay RISKY/UNKNOWN. Run from a VPS with port 25 open and a PTR record.
 */
import dns from "node:dns/promises";
import net from "node:net";

export type EmailStatus = "VERIFIED" | "RISKY" | "INVALID" | "UNKNOWN";
export interface Candidate { email: string; status: EmailStatus }

const clean = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");

export function candidatesFor(fullName: string, domain: string): string[] {
  const [f, ...rest] = fullName.trim().split(/\s+/).map(clean).filter(Boolean);
  const l = rest.length ? rest[rest.length - 1] : "";
  if (!f) return [];
  const list = [`${f}@${domain}`];
  if (l) list.push(`${f}.${l}@${domain}`, `${f}${l}@${domain}`, `${f[0]}${l}@${domain}`, `${f}.${l[0]}@${domain}`, `${f}_${l}@${domain}`, `${l}@${domain}`);
  return Array.from(new Set(list));
}

async function mxHost(domain: string): Promise<string | null> {
  try {
    const mx = (await dns.resolveMx(domain)).sort((a, b) => a.priority - b.priority);
    return mx[0]?.exchange ?? null;
  } catch { return null; }
}

/** Returns SMTP reply code for RCPT TO, or null if the conversation could not be completed. */
function rcpt(host: string, address: string, timeoutMs = 8000): Promise<number | null> {
  return new Promise((resolve) => {
    const sock = net.connect(25, host);
    const steps = [`HELO ${process.env.SMTP_HELO_DOMAIN || "example.com"}`, `MAIL FROM:<${process.env.SMTP_PROBE_FROM || "probe@example.com"}>`, `RCPT TO:<${address}>`, "QUIT"];
    let i = -1, buf = "", done = false;
    const finish = (v: number | null) => { if (!done) { done = true; sock.destroy(); resolve(v); } };
    sock.setTimeout(timeoutMs, () => finish(null));
    sock.on("error", () => finish(null));
    sock.on("data", (d) => {
      buf += d.toString();
      if (!buf.endsWith("\n")) return;
      const code = Number(buf.slice(0, 3)); const complete = !/^\d{3}-/m.test(buf.trim().split("\n").pop() ?? "");
      buf = "";
      if (!complete) return;
      if (i === 2) return finish(code);              // reply to RCPT TO
      if (code >= 400) return finish(code);
      i++; sock.write(steps[i] + "\r\n");
    });
  });
}

export async function findAndVerify(fullName: string, domain: string): Promise<{ best: string | null; status: EmailStatus; candidates: Candidate[] }> {
  const cands = candidatesFor(fullName, domain);
  const host = await mxHost(domain);
  if (!host) return { best: null, status: "INVALID", candidates: cands.map((email) => ({ email, status: "INVALID" as const })) };

  // catch-all probe: a random mailbox should be rejected by a real server
  const probe = await rcpt(host, `zz-${Math.random().toString(36).slice(2, 10)}@${domain}`);
  if (probe === null) return { best: cands[0] ?? null, status: "UNKNOWN", candidates: cands.map((email) => ({ email, status: "UNKNOWN" as const })) };
  const catchAll = probe >= 200 && probe < 300;

  const out: Candidate[] = [];
  for (const email of cands) {
    const code = await rcpt(host, email);
    const status: EmailStatus = code === null ? "UNKNOWN" : code >= 200 && code < 300 ? (catchAll ? "RISKY" : "VERIFIED") : code >= 500 ? "INVALID" : "UNKNOWN";
    out.push({ email, status });
    if (status === "VERIFIED") break; // stop at first confirmed mailbox
  }
  const rank: EmailStatus[] = ["VERIFIED", "RISKY", "UNKNOWN", "INVALID"];
  const best = [...out].sort((a, b) => rank.indexOf(a.status) - rank.indexOf(b.status))[0];
  return { best: best && best.status !== "INVALID" ? best.email : null, status: best?.status ?? "UNKNOWN", candidates: out };
}
