/**
 * Cost per 1,000 founders for finding + verifying emails. Every number is an EDITABLE ASSUMPTION shown in the UI,
 * not a vendor quote: check current prices before relying on it.
 */
export interface CostAssumptions {
  vpsMonthlyUsd: number;       // small VPS with outbound port 25 open (for SMTP checks)
  foundersPerMonth: number;    // volume that the VPS cost is spread across
  ambiguousShare: number;      // share of founders the free checks can't settle (catch-all, hosted mailboxes)
  paidVerifyUsdPerCheck: number; // optional paid verification API, per address
  paidFindUsdPerContact: number; // for comparison: a paid "find the email" database, per contact
  usdToInr: number;
}
export const DEFAULT_ASSUMPTIONS: CostAssumptions = { vpsMonthlyUsd: 6, foundersPerMonth: 10000, ambiguousShare: 0.4, paidVerifyUsdPerCheck: 0.007, paidFindUsdPerContact: 0.05, usdToInr: 85 };

export interface CostLine { label: string; usd: number; note: string }
export interface CostPlan { name: string; lines: CostLine[]; totalUsd: number; totalInr: number; verdict: string }

export function costPer1000(a: CostAssumptions): CostPlan[] {
  const plan = (name: string, lines: CostLine[], verdict: string): CostPlan => {
    const totalUsd = lines.reduce((n, l) => n + l.usd, 0);
    return { name, lines, totalUsd, totalInr: totalUsd * a.usdToInr, verdict };
  };
  const vps = (a.vpsMonthlyUsd / Math.max(a.foundersPerMonth, 1)) * 1000;
  const paid = a.ambiguousShare * 1000 * a.paidVerifyUsdPerCheck;
  return [
    plan("Free (what this app does by default)", [
      { label: "Pattern generation + format check", usd: 0, note: "runs locally" },
      { label: "MX / domain check (DNS)", usd: 0, note: "public DNS lookups" },
    ], "Confirms the domain can receive mail and ranks the likeliest address. It cannot confirm the mailbox exists."),
    plan("Recommended: free checks + own SMTP probe", [
      { label: "Pattern + DNS", usd: 0, note: "local" },
      { label: "SMTP mailbox probe on a small VPS", usd: vps, note: `$${a.vpsMonthlyUsd}/month over ${a.foundersPerMonth.toLocaleString()} founders` },
    ], "Confirms many mailboxes. Hosted mailboxes (Google Workspace, Microsoft 365) and catch-all domains stay uncertain."),
    plan("Hybrid: own probe + paid verifier for the uncertain share", [
      { label: "SMTP probe on a small VPS", usd: vps, note: "as above" },
      { label: `Paid verification for ${(a.ambiguousShare * 100).toFixed(0)}% of founders`, usd: paid, note: `$${a.paidVerifyUsdPerCheck}/check` },
    ], "Highest confidence for a still-small bill."),
    plan("For comparison: paid email-finder database", [
      { label: "Per-contact lookup", usd: 1000 * a.paidFindUsdPerContact, note: `$${a.paidFindUsdPerContact}/contact` },
    ], "Simple, but several times more expensive and still needs verification."),
  ];
}
