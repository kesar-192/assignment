"use client";
import { useState } from "react";
import { costPer1000, DEFAULT_ASSUMPTIONS, type CostAssumptions } from "@/lib/costs";

const FIELDS: [keyof CostAssumptions, string, string][] = [
  ["vpsMonthlyUsd", "VPS per month (USD)", "A small server with outbound port 25 open, for SMTP checks"],
  ["foundersPerMonth", "Founders checked per month", "The VPS cost is spread over this volume"],
  ["ambiguousShare", "Share the free checks can't settle (0 to 1)", "Catch-all domains and hosted mailboxes stay uncertain"],
  ["paidVerifyUsdPerCheck", "Paid verifier, USD per check", "Optional. Check a vendor's current price"],
  ["paidFindUsdPerContact", "Paid finder database, USD per contact", "For comparison only"],
  ["usdToInr", "USD to INR", "Edit to today's rate"],
];

/** Transparent cost per 1,000 founders. Every number is an editable assumption, not a quote. */
export default function CostCalculator() {
  const [a, setA] = useState<CostAssumptions>(DEFAULT_ASSUMPTIONS);
  const plans = costPer1000(a);
  return (
    <div className="space-y-5">
      <p className="text-sm text-ink/80">What it costs to find and check founder emails for <b>1,000 founders</b>. These are assumptions you can change, not vendor quotes. The app itself uses the free row.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">Cost per 1,000 founders by approach</caption>
          <thead className="border-b border-periwinkle-200 text-ink/60"><tr><th className="py-2 pr-3">Approach</th><th className="py-2 pr-3">What you get</th><th className="py-2 pr-3 text-right">USD</th><th className="py-2 text-right">INR</th></tr></thead>
          <tbody>
            {plans.map((p, i) => (
              <tr key={p.name} className={`border-b border-periwinkle-100 align-top ${i === 1 ? "bg-periwinkle-50" : ""}`}>
                <td className="py-3 pr-3 font-medium">{p.name}<ul className="mt-1 space-y-0.5 text-xs font-normal text-ink/60">{p.lines.map((l) => <li key={l.label}>{l.label}: ${l.usd.toFixed(2)} <span className="text-ink/40">({l.note})</span></li>)}</ul></td>
                <td className="py-3 pr-3 text-ink/70">{p.verdict}</td>
                <td className="py-3 pr-3 text-right font-serif text-xl">${p.totalUsd.toFixed(2)}</td>
                <td className="py-3 text-right font-serif text-xl">₹{Math.round(p.totalInr).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="text-sm"><summary className="cursor-pointer font-medium text-royal">Edit assumptions</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {FIELDS.map(([k, label, hint]) => (
            <div key={k}><label className="label" htmlFor={`c-${k}`}>{label}</label>
              <input id={`c-${k}`} type="number" step="any" min={0} className="input" value={a[k]} onChange={(e) => setA({ ...a, [k]: Math.max(0, Number(e.target.value) || 0) })} />
              <p className="muted mt-1 text-xs">{hint}</p></div>
          ))}
        </div>
        <button className="btn-ghost btn-sm mt-3" onClick={() => setA(DEFAULT_ASSUMPTIONS)}>Reset to defaults</button>
      </details>
    </div>
  );
}
