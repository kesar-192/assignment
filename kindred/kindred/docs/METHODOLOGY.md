# Methodology: Kindred, a cold-emailing tool for networking and recruiting

Reference product: mpped.com (used only to understand the flow). Everything here is open source: Next.js, TypeScript, Tailwind, Prisma, Auth.js, Nodemailer, node-cron, pdf-parse, and open-weight Llama 3 / Mistral via Ollama, Groq or Hugging Face.

## 1. What I took from the reference
Mapped's core loop: (1) read your background, (2) rank people by what you have in common, (3) draft a personal email for each, (4) track the pipeline to a coffee chat. I rebuilt that loop and generalised it from investment banking to any field and country, then added a startup and founder layer for this assignment.

## 2. Matching and ranking
Each person is flattened into typed attributes (university, high school, hometown, nationality, interests, companies). Shared attributes score `BASE[type] × ln(1 + N/df)`, where `df` is how many people in the directory share the attribute, so rare ties outrank common ones. The heaviest tie is shown as the badge and the rest as `+N`. Implemented as pure functions in `src/lib/matching.ts`.

## 3. Draft generation
An open-weight LLM gets only verified facts (sender intro, recipient role/firm, the top connection and up to two others) and must return JSON `{subject, body}` under 120 words, asking for a 15-20 minute chat. If no model is configured or the call fails, a template engine renders the same connection sentence, so generation never blocks. The user reviews and edits every draft; nothing sends automatically.

## 4. Startup database
**Selection rubric (0-100, `src/lib/startupScore.ts`):** engineering-led product +30; stage where an intern can own real work (Seed/Series A-B 25, Series C+ 18, public/profitable 12); hard problem domains such as AI, fintech infrastructure, developer tools, data, climate, health +20; founded 2012 or later +10; India-based +15. The rubric is deliberately simple and explainable; each point can be defended in an interview.

**Sourcing:** the seed holds 24 Indian startups with public founder names, compiled from public knowledge and company websites. It is a starter set, meant to be extended (CSV import or direct inserts) from lists such as Tracxn, Inc42, YourStory and Crunchbase, then re-scored. Founders and company status change, so every record needs a quick check against the company's own site before outreach.

## 5. Founder emails: find, then verify
1. **Find:** generate candidates from common patterns (`first@`, `first.last@`, `flast@`, ...) on the company domain.
2. **Verify:** syntax and MX lookup; a catch-all probe with a random mailbox; then an SMTP `RCPT TO` probe per candidate (no message is sent).
3. **Label honestly:** `VERIFIED` (mailbox accepted, domain not catch-all), `RISKY` (catch-all domain), `INVALID`, `UNKNOWN` (blocked or hidden, as with many Google Workspace / Microsoft 365 setups).
4. Only `VERIFIED` and `RISKY` founders can be added to the outreach directory. Bounces are caught at send time and retried on the next weekday, with an alternate-address switch.

**Cost per 1,000 founders (estimate, not measured):**
- Pattern generation and SMTP probing: effectively compute only. A small VPS with outbound port 25 open is roughly $5-10 per month, so well under $1 per 1,000 founders at this volume.
- Fallback for `RISKY`/`UNKNOWN` results (assume 30-50% of founders): a paid verification API at about $0.005-0.01 per address adds roughly $2-5 per 1,000 founders. Check current vendor pricing before relying on this.
- Expected total: about $2-6 per 1,000 founders, plus the human time to confirm founder names. Paid "find the email" databases are the expensive alternative, usually several times this per contact.

## 6. Follow-ups and pipeline
`node-cron` runs every minute: sends scheduled emails, retries bounces, and sends follow-ups on day 7, 14 and 21 from the cycle start, only inside Mon-Fri 09:00-17:00 in the configured timezone. Replies, `Booked` and `Completed` stop the sequence; cancelling a booking resets it. Past chats (pasted names or CSV) are matched by LinkedIn URL, then name, and are excluded from drafting and sending.

## 7. Limitations
- Reply and async-bounce detection are manual; the next step is IMAP polling or provider webhooks.
- Resume parsing is heuristic unless an LLM is configured.
- SMTP verification is unreliable on catch-all and hidden-mailbox providers, and port 25 is often blocked.
- No rate limiting, warm-up or unsubscribe handling yet; required before real volume.
- Cold outreach to individuals should respect consent and India's DPDP Act; keep volumes low and personal.

## 8. Where I would take it
Automatic reply and bounce detection; a "why this person" explanation per draft; founder signals (recent hiring posts, open-source activity) feeding the rank; per-day sending caps and domain warm-up; subject-line experiments; a browser extension to capture contacts. Direction: stay narrow, so a student with no network can get one real conversation with a founder, and let the quality of the first email be the product.
