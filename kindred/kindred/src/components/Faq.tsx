"use client";
import { useState } from "react";

const ITEMS = [
  ["What does Kindred do?", "Kindred ranks professionals by what you have in common with them, drafts a personal first email to each one, and tracks the follow-ups and coffee chats that come next."],
  ["Who is it for?", "Students and early-career professionals who want warm, personal outreach for networking or recruiting, in any field or country."],
  ["Will Kindred send emails without my review?", "No. You edit every draft and confirm the address. Approved emails go out from your own SMTP mailbox, immediately or at a business-hours time you pick."],
  ["How are contacts ranked?", "Each shared tie (school, high school, hometown, nationality, interest, past company) earns points. Rarer ties earn more, so a small high school outranks a huge university. The top tie shows as a badge, with a +N for the rest."],
  ["Which AI models does it use?", "Open-weight models only: Llama 3 or Mistral through Ollama, Groq or Hugging Face. With no model configured, a template engine writes the draft instead."],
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
            <span aria-hidden className={`text-royal transition-transform ${open === i ? "rotate-45" : ""}`}>+</span>
          </button>
          {open === i && <p id={`faq-${i}`} className="px-6 pb-5 text-ink/70">{a}</p>}
        </div>
      ))}
    </div>
  );
}
