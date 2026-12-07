/**
 * Founder email discovery + verification. Free and local by default.
 *   1. generate candidates from common patterns, ordered by how common they are
 *   2. syntax check (offline)
 *   3. DNS check: does the domain have a mail server (MX, or an A record as RFC 5321 fallback)? Also names the mail host
 *   4. OPTIONAL SMTP probe (EMAIL_CHECK_MODE=smtp): catch-all test + RCPT TO per candidate. Never sends a message.
 *
 * EMAIL_CHECK_MODE: "offline" (no network) | "dns" (default) | "smtp" (needs outbound port 25).
 * Statuses: VERIFIED (mailbox accepted, domain not catch-all) | LIKELY (domain ok, best pattern guess)
 *           | RISKY (catch-all, so acceptance means nothing) | UNKNOWN | INVALID (domain cannot receive mail)
 */
import dns from "node:dns/promises";
import net from "node:net";

export type EmailStatus = "VERIFIED" | "LIKELY" | "RISKY" | "UNKNOWN" | "INVALID";
export interface Candidate { email: string; status: EmailStatus; reason: string }
export interface Discovery {
  best: string | null; status: EmailStatus; candidates: Candidate[];
  checks: { mode: string; syntaxOk: boolean; mxHost: string | null; provider: string; catchAll: boolean | null; note: string };
}

const clean = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
export const syntaxOk = (e: string) => /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(e);

/** Ordered by how common each pattern is at small startups (an assumption, documented in the methodology). */
export function candidatesFor(fullName: string, domain: string): string[] {
  const [f, ...rest] = fullName.trim().split(/\s+/).map(clean).filter(Boolean);
  const l = rest.length ? rest[rest.length - 1] : "";
  if (!f) return [];
  const list = [`${f}@${domain}`];
  if (l) list.push(`${f}.${l}@${domain}`, `${f}${l}@${domain}`, `${f[0]}${l}@${domain}`, `${f}.${l[0]}@${domain}`, `${f}_${l}@${domain}`, `${l}@${domain}`);
  return Array.from(new Set(list));
}

const providerOf = (host: string) => (/google|googlemail|aspmx/i.test(host) ? "Google Workspace" : /outlook|protection\.outlook|microsoft/i.test(host) ? "Microsoft 365" : /zoho/i.test(host) ? "Zoho Mail" : "Other / self-hosted");

let dnsOk: boolean | null = null;
/** Guards against false "invalid domain" results when this machine simply has no DNS access. */
async function dnsWorks() {
  if (dnsOk === null) { try { await dns.resolve4("example.com"); dnsOk = true; } catch { dnsOk = false; } }
  return dnsOk;
}

async function mailHost(domain: string): Promise<{ host: string | null; unreachable: boolean }> {
  try {
    const mx = (await dns.resolveMx(domain)).sort((a, b) => a.priority - b.priority);
    if (mx.length) return { host: mx[0].exchange, unreachable: false };
  } catch (e) { if (!["ENODATA", "ENOTFOUND"].includes((e as { code?: string }).code ?? "")) return { host: null, unreachable: true }; }
  try { await dns.resolve4(domain); return { host: domain, unreachable: false }; } catch (e) { return { host: null, unreachable: !["ENODATA", "ENOTFOUND"].includes((e as { code?: string }).code ?? "") }; }
}

/** SMTP reply code for RCPT TO, or null if the conversation could not complete. */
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
      const last = buf.trim().split("\n").pop() ?? ""; const code = Number(last.slice(0, 3)); const more = last[3] === "-";
      buf = "";
      if (more) return;
      if (i === 2) return finish(code);
      if (code >= 400) return finish(code);
      i++; sock.write(steps[i] + "\r\n");
    });
  });
}

export async function discover(fullName: string, domain: string, mode = process.env.EMAIL_CHECK_MODE || "dns"): Promise<Discovery> {
  const cands = candidatesFor(fullName, domain);
  const base = { mode, syntaxOk: cands.length > 0 && cands.every(syntaxOk), mxHost: null as string | null, provider: "Unchecked", catchAll: null as boolean | null, note: "" };
  const mk = (status: EmailStatus, first: string, rest: string, note = ""): Discovery => {
    const candidates = cands.map((email, i) => ({ email, status: i === 0 ? status : status === "INVALID" ? "INVALID" as const : "UNKNOWN" as const, reason: i === 0 ? first : rest }));
    return { best: status === "INVALID" ? null : cands[0] ?? null, status, candidates, checks: { ...base, note } };
  };
  if (!base.syntaxOk) return mk("INVALID", "Name or domain gives an invalid address", "Invalid format", "Fix the founder name or startup domain.");
  if (mode === "offline") return mk("UNKNOWN", "Pattern guess only (offline mode, no network checks)", "Lower-ranked pattern guess");

  let { host, unreachable } = await mailHost(domain);
  if (!host && !unreachable && !(await dnsWorks())) unreachable = true; // no DNS here: don't blame the domain
  if (unreachable) return mk("UNKNOWN", "Pattern guess; DNS could not be reached from this network", "Lower-ranked pattern guess", "DNS lookups failed. Check your connection.");
  if (!host) return mk("INVALID", `${domain} has no mail server`, "Domain cannot receive mail", "The domain has no MX or A record.");
  base.mxHost = host; base.provider = providerOf(host);

  if (mode !== "smtp") {
    return { ...mk("LIKELY", `Domain accepts mail (${base.provider}); most common pattern`, "Lower-ranked pattern guess", "Mailbox existence is not checked in DNS mode. Enable EMAIL_CHECK_MODE=smtp to probe."), checks: { ...base, note: "Mailbox existence is not checked in DNS mode. Enable EMAIL_CHECK_MODE=smtp to probe." } };
  }
  const probe = await rcpt(host, `zz-${Math.random().toString(36).slice(2, 10)}@${domain}`);
  if (probe === null) return { ...mk("LIKELY", "Domain accepts mail; SMTP probe was blocked (port 25 closed?)", "Lower-ranked pattern guess"), checks: { ...base, note: "SMTP probe could not connect. Many networks block outbound port 25." } };
  const catchAll = probe >= 200 && probe < 300;
  base.catchAll = catchAll;
  const out: Candidate[] = [];
  for (const email of cands) {
    const code = await rcpt(host, email);
    const status: EmailStatus = code === null ? "UNKNOWN" : code >= 200 && code < 300 ? (catchAll ? "RISKY" : "VERIFIED") : code >= 500 ? "INVALID" : "UNKNOWN";
    out.push({ email, status, reason: code === null ? "No SMTP answer" : `SMTP replied ${code}` });
    if (status === "VERIFIED") break;
  }
  const rank: EmailStatus[] = ["VERIFIED", "RISKY", "LIKELY", "UNKNOWN", "INVALID"];
  const best = [...out].sort((a, b) => rank.indexOf(a.status) - rank.indexOf(b.status))[0];
  const note = catchAll ? "This domain accepts every address, so a positive reply proves nothing." : base.provider !== "Other / self-hosted" ? `${base.provider} often hides whether a mailbox exists.` : "";
  return { best: best && best.status !== "INVALID" ? best.email : null, status: best?.status ?? "UNKNOWN", candidates: out, checks: { ...base, note } };
}
