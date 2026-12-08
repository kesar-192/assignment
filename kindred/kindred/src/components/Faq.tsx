"use client";
import { useState } from "react";

const ITEMS = [
  ["What does Kindred do?", "Kindred ranks professionals by what you have in common with them, drafts a personal first email to each one, and tracks the follow-ups and coffee chats that come next."],
  ["Who is it for?", "Students and early-career professionals who want warm, personal outreach for networking or recruiting, in any field or country."],
  ["Will Kindred email founders?", "Not in the default safe test mode. Every send is delivered only to your own test address, labelled with who it was written for. Sample founders are always redirected, even if live mode is enabled."],
  ["How are founders ranked?", "Your résumé facts and targets are compared with each founder and startup: shared school or employer, matching interests, skills, location and stage, plus a transparent startup Fit Score. Every point is shown, with a one-line reason."],
  ["Do I need any API keys?", "No. Résumé parsing, ranking, email checks and drafting run locally with rule-based code. An open-source model (Ollama) is optional for nicer drafts."],
  ["What happens after I send?", "Follow-ups go out on day 7, 14 and 21 unless the person replies or you mark them Booked or Completed. If a booked meeting is cancelled, the sequence starts again."],
];

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-periwinkle-200 rounded-2xl border border-periwinkle-200 bg-white">
      {ITEMS.map(([q, a], i) => (
        <div key={q}>
          <button
            className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
            aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}
          >
            {q}
            <span aria-hidden className="text-royal" style={{ display: "inline-block", transform: `rotate(${open === i ? 45 : 0}deg)`, transition: "transform 160ms var(--ease)" }}>+</span>
          </button>
          {open === i && <p id={`faq-${i}`} className="px-6 pb-5 text-ink/70">{a}</p>}
        </div>
      ))}
    </div>
  );
}
