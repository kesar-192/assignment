# Kindred: a cold-emailing tool for Indian startups

Built for the Proofr Founding Full-Stack Intern assignment. Workflow reference: Mapped (landing page and video only). The pool is a curated database of **Indian startups and their founders**; the app ranks them against *your* background, explains why each is relevant, drafts a short personal email from genuine overlaps, and tracks the outreach.

**100% free to run. No API keys needed. Founders are never emailed** (safe test mode, see below).

## Run locally

Requirements: Node.js 20+ and a MongoDB Atlas database. In Atlas, create a database user with read/write access and allow your machine's IP in Network Access.

```bash
npm install
cp .env.example .env
```

Edit `.env`: set `DATABASE_URL` to your Atlas `mongodb+srv://.../kindred` connection string, and set `NEXTAUTH_SECRET` to the output of `openssl rand -base64 32`. URL-encode special characters in the database password. Then run:

```bash
npx prisma generate
npm run setup    # pushes the schema and seeds 24 startups, 54 founders, and a demo account
npm run dev
```

Open http://localhost:3000. Demo login: `demo@kindred.dev` / `demo1234`, or sign up and go through onboarding. Without SMTP configured, emails are written to the in-app **Test outbox** and the server console.

Check changes with `npm run typecheck` and `npm run build`.

Free hosting: Render / Railway / Fly or Vercel with MongoDB Atlas. The cron worker needs a long-running process; on serverless set `ENABLE_CRON=false` and call `POST /api/cron/tick` with `x-cron-secret`.

## How it maps to the brief

| Brief asks for | Where |
|---|---|
| **Add your background**: CV or profile + answers, extracted facts | `/onboarding`, `/settings/profile`. PDF / DOCX / TXT parsed locally (`pdf-parse`, `mammoth`); heuristics + a keyword dictionary extract education, companies, roles, skills, and infer interests. Everything is an editable card. Targets (sectors, cities, stages) are part of the profile |
| **Your own database of startups in India** | `prisma/startups.ts`: 24 startups, 54 founders, each with sector, stage, HQ, tags and a "why it's a fit". Filter, search, **add your own startups and founders** on `/startups` |
| **Founder emails: how to find, check, and cost per 1,000** | `src/lib/emailFinder.ts` + cost panel on `/startups` (editable assumptions, USD and INR). Details below |
| **Find the right people**: ranked, with role, company and reason | `/people`: match score (0-100), role, company, and a plain-English reason per row |
| **Profile view** | Click any founder: background, company context, every overlap point, email status |
| **Review and send**: short personal email, editable, test send only | `/messages`: edit subject/body/sign-off, "Send test to me", Test outbox. Safe test mode guard below |
| **Track outreach** | `/pipeline`: Shortlisted, Drafted, Scheduled, Test sent, Follow-up, Replied, Meeting booked, Closed, Bounced, with notes and next step. Persisted in the database |

## Submission materials
The [submission answer draft](docs/SUBMISSION_ANSWERS.md) includes the database and founder-email approach. The [methodology document](docs/METHODOLOGY.md) explains the sourcing, scoring, email checks, costs, and trade-offs; copy it to Google Docs and enable viewer access for anyone with the link before submitting.

## Safe test mode (founders are never emailed)
`SEND_MODE=test` is the default. Every send (initial, follow-up, thank-you) is delivered **only to your own test address** (your account email, or the one set under Account), with a banner and subject tag showing who it was written for. The guard lives in one place (`src/lib/sendGuard.ts`) and is applied inside `deliver()`, so no code path bypasses it. Even with `SEND_MODE=live`, the seeded sample founders are always redirected. Real sending only ever applies to contacts you add yourself.

## Matching and personalisation
`src/lib/founderMatch.ts` scores each founder 0-100 and keeps every reason:

| Signal | Max | Example reason |
|---|---|---|
| Interest / target-sector overlap | 30 | "You're targeting fintech; Razorpay works in fintech infra" |
| Shared education | 25 | "You both studied at IIT Roorkee" |
| Shared past company | 20 | "You both have Microsoft on your résumé" |
| Opt-in groups | 20 | "You both belong to ..." (off by default) |
| Skills fit | 12 | "Your skills (Python, SQL) fit the kind of work Atlan does" |
| Location | 10 | "Based in Bengaluru, one of your target cities" |
| Stage | 10 | "Stage fit: Series A-B, as you prefer" |
| Startup Fit Score baseline | 15 | 0.15 x the transparent 0-100 Fit Score |

Topic matching uses a small keyword dictionary (`src/lib/topics.ts`): rule-based, deterministic, no model. **Honesty rule:** only *genuine* overlaps (education, employer, interests, skills, groups) become the email hook. If there is none, the draft says it has been following what the startup builds, never invents a connection. An open-source LLM (Ollama) can polish wording, but it only receives those verified facts.

## Founder emails: find, check, cost
1. **Find:** candidates from common patterns (`first@`, `first.last@`, `flast@`...), ordered by how common they are.
2. **Check (free, default `EMAIL_CHECK_MODE=dns`):** format check, then DNS: does the domain have a mail server (MX, or A fallback), and which provider (Google Workspace, Microsoft 365...). Result: **Likely**. If DNS is unreachable the status is Unknown, never a false "invalid".
3. **Verify (optional `EMAIL_CHECK_MODE=smtp`):** catch-all test with a random mailbox, then `RCPT TO` per candidate. No message is ever sent. Needs outbound port 25 (a small VPS). Results: **Verified**, **Risky** (catch-all), Unknown, Invalid. Hosted mailboxes often stay uncertain, and the UI says so.
4. Lookups are rate-limited (40/hour/user) so the feature can't be used as a scanner.

**Cost per 1,000 founders** (assumptions, all editable in the UI): free checks $0; own SMTP probe on a ~$6/month VPS spread over 10,000 founders about **$0.60 (₹51)**; plus a paid verifier for the ~40% uncertain share at ~$0.007/check about **$3.40 (₹289)**; a paid finder database for comparison about $50.

## Other features
Opt-in affinity groups, Gmail/Outlook connections, calendar availability and booking link, weekly goal, daily send batches, Past chats import (paste or CSV, excluded from drafting), JSON data export and 30-day account deletion: see `/settings/account`. All optional; none needs a key unless you choose to connect Google or Microsoft.

## Stack
Next.js 14 + TypeScript + Tailwind, Prisma + MongoDB, Auth.js, Nodemailer, node-cron, pdf-parse, mammoth, optional Ollama. Everything open source.

## Secrets
`.env` is git-ignored and **must never be committed or zipped**. `npm run check:secrets` scans the repo for key-like strings and for a stray `.env`. Run it before you push.

## Known limitations
- Founder education/employer data is sparse (only what is widely reported); it is editable and matching degrades gracefully.
- DNS mode cannot confirm a mailbox exists; SMTP mode needs port 25 and is unreliable on Google/Microsoft-hosted mail.
- Reply and bounce detection are manual (no inbox access).
- The startup list is a small, hand-curated sample. Founders and companies change, so verify before real use.
