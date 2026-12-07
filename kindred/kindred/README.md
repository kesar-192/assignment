# Kindred: AI-powered outreach for networking & recruiting

A full-stack take on the idea behind [Mapped](https://mpped.com): rank people by what you have in common with them, draft a personal cold email to each, and run the follow-ups and coffee-chat pipeline. Built from a minimal brief using **only open-source tools and open-weight models**.

## Stack (all open source)

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js 14 (App Router) + TypeScript | One codebase for UI and API routes |
| Styling | Tailwind CSS, Newsreader + Inter (Google Fonts, OFL) | Editorial serif headings, clean sans UI |
| Database | Prisma + SQLite (swap to PostgreSQL in one line) | Zero-setup local dev |
| Auth | Auth.js / NextAuth v4: credentials (bcrypt) + optional Google | Open source, JWT sessions |
| Resume parsing | `pdf-parse` + heuristics, optional LLM structuring | No paid parser |
| LLM | Llama 3 / Mistral via **Ollama**, **Groq** (open weights) or **Hugging Face**; template fallback | Works with no key at all |
| Email | Nodemailer over any SMTP | Logs to console if SMTP is not configured |
| Scheduler | `node-cron` started from `src/instrumentation.ts` | Follow-ups, scheduled sends, retries |

## Quick start

```bash
npm install
cp .env.example .env          # set NEXTAUTH_SECRET (openssl rand -base64 32)
npm run setup                 # creates the SQLite DB and seeds 36 fictional people + demo user
npm run dev                   # http://localhost:3000
```

Demo login: `demo@kindred.dev` / `demo1234` (or sign up and go through onboarding). `npm run seed` re-seeds the directory.

### Turn on a real model (optional)
- **Ollama (local):** `ollama pull llama3.1:8b`, then `LLM_PROVIDER=ollama`.
- **Groq:** `LLM_PROVIDER=groq`, `GROQ_API_KEY=...` (hosts open-weight Llama 3).
- **Hugging Face:** `LLM_PROVIDER=huggingface`, `HF_TOKEN=...`.
- Any provider error falls back to the template engine, so draft generation never blocks.

### Turn on real sending (optional)
Set `SMTP_HOST/PORT/USER/PASS/SMTP_FROM`. Emails go out from your SMTP account with `Reply-To` set to your own address. Without SMTP they are printed to the server console.

## Pages

| Route | What it does |
|---|---|
| `/` | Landing: nav, hero, 3-step walkthrough, FAQ accordion, footer |
| `/signin`, `/signup` | Auth.js credentials (+ Google). Middleware protects app routes; new users are redirected to onboarding |
| `/onboarding`, `/settings/profile` | PDF resume upload, hometown / high school / nationality / interests, editable "profile fact" cards |
| `/startups` | 24 Indian startups with a transparent fit score; find and verify founder emails; add a founder to People |
| `/people` | Ranked directory, top-connection badge + `+N`, search, multi-select, detail drawer, **Generate drafts** |
| `/messages` | Draft review: edit subject / body / sign-off, **Email me a copy**, **Send now**, **Schedule send**, bounce handler |
| `/settings/past-chats` | Paste names or upload CSV (`name, firm, linkedin_url`) to de-duplicate |
| `/templates` | Editable Initial, Follow-up 1/2/3, Thank-you and Global signature |
| `/settings/account` | **Account**: General (identity, sign-in, opt-in groups), Outreach (Gmail/Outlook, calendars, weekly hours, goal, daily limit), Data & Deletion |
| `/book/[slug]` | Public page showing only your open, conflict-free slots |
| `/pipeline` | Kanban over all 8 statuses + sent / reply rate / booked metrics |

## Architecture

```
prisma/schema.prisma      User, ProfileFact, Person, Outreach, MessageLog, Template, PastChat
prisma/seed.ts            36 fictional professionals + demo user
src/lib/matching.ts       ranking engine (pure functions, unit-testable)
src/lib/llm.ts            provider adapters + prompt
src/lib/outreach.ts       compose, send, bounce/retry, follow-ups, tick()
src/lib/scheduler.ts      node-cron wiring (started by src/instrumentation.ts)
src/lib/resume.ts         PDF text -> profile facts
src/app/api/**            route handlers (all scoped to the signed-in user)
src/app/(app)/**          authenticated pages
```

### Matching algorithm
Each person is flattened into typed attributes: university, high school, hometown (city), nationality, interests, and companies (current firm + past companies). The user's profile facts are matched against them after normalisation (case, punctuation, filler words like "University of" / "Men's"). Interests also match fuzzily (`lacrosse` ~ `men's lacrosse`).

Every shared attribute gets a weight:

```
weight = BASE[type] × ln(1 + N / df)
```

- `BASE`: high school 4, university 3, company 2.5, hometown 2.5, interest 2, nationality 1.5
- `N`: size of the directory; `df`: how many people share that exact attribute

Rare ties are worth more: a high school shared by 2 of 36 people outscores a university shared by 10. A person's score is the sum of their weights. The heaviest match becomes the badge (e.g. "Same High School", "Shared Interest: Chess"), and the remaining count is shown as `+N`. Ties are broken alphabetically. The drawer lists every match.

### Draft generation
`composeInitial` ranks the person, takes the top match plus up to two others, and asks the LLM for JSON `{subject, body}` under a strict prompt (under 120 words, mention only the supplied connection, ask for 15-20 minutes, no sign-off). The signature is stored separately and defaults to `Best,\n<First name>` from the Global signature template. If no model is configured or the call fails, the **Initial outreach template** is rendered with the same connection sentence.

### Sending, bounces and scheduling
- **Email me a copy** sends `[Preview] <subject>` to the user's own address.
- **Schedule send** snaps any chosen time to the next Mon-Fri 09:00-17:00 slot in `BUSINESS_TZ`; cron sends it when due.
- **Bounce handling:** an SMTP failure or rejected recipient sets `BOUNCED`, records the reason and schedules an automatic retry at the next weekday business-hours slot (up to 3 attempts). The user can also **Switch and resend** to the person's alternate address.
- Asynchronous bounces (a DSN arriving later) are not auto-detected. Plug IMAP or a provider webhook into `mark_bounced`-style updates on `Outreach`.

### Follow-up cadence
`tick()` runs every minute: (1) sends due scheduled emails; (2) during business hours only, retries bounces and sends follow-ups 1/2/3 at day 7/14/21 from `cycleStartAt`, skipping anyone who replied, is `Booked`, or is `Completed`. Each follow-up uses the user's template. **Cancelled** on a booked meeting resets `followUpsSent`, sets a new cycle start and restarts the day 7/14/21 sequence. Replies are marked manually (**Replied**) for now. For serverless hosting, set `ENABLE_CRON=false` and call `POST /api/cron/tick` with header `x-cron-secret` every minute.

### Past chats / de-duplication
Names or CSV rows are matched to the directory by LinkedIn URL first, then normalised name (firm breaks ties). Matched people show **Completed**, cannot be drafted or sent to, scheduled drafts for them return to **Drafts**, and in-flight outreach becomes **Completed**.

## Startups and founder emails
`prisma/startups.ts` seeds 24 Indian startups and public founder names (verify against company sites; extend freely). `src/lib/startupScore.ts` scores each 0-100 with an explainable rubric. `src/lib/emailFinder.ts` generates pattern candidates and verifies them with MX lookup, a catch-all probe and an SMTP `RCPT TO` check, labelling results Verified / Risky / Invalid / Unknown. Port 25 must be open outbound; on blocked networks everything shows Unknown. Verified or Risky founders can be added to People and flow through ranking, drafting, sending and follow-ups. See `docs/METHODOLOGY.md` and `docs/SUBMISSION_ANSWERS.md`.

## Account & Settings (`/settings/account`)

| Area | How it works |
|---|---|
| **Identity** | `displayName` drives sign-offs; `orgName` is added to subjects and exposed as `{{senderOrg}}` |
| **Sign out of this browser** | Auth.js uses per-browser JWT cookies, so `signOut()` ends only this session; other devices stay signed in |
| **Group matching (opt-in, OFF by default)** | Faith / civic / alumni / cultural groups are stored as `GROUP` facts and counted in ranking and AI drafts only while the toggle is on (`rankFacts`). Turning it off pauses them; "Delete them" removes them |
| **Gmail / Outlook sending** | OAuth (`src/lib/connections.ts`), send-only scopes, tokens AES-256-GCM encrypted. `sendAs()` sends via Gmail API / Microsoft Graph, else SMTP. If the mailbox needs reconnecting, the draft is kept (not marked bounced). The "Copy email" button in Messages remains |
| **Calendars + weekly hours** | Free/busy only. Open slots = weekly hours minus busy time on every connected calendar; if a calendar can't be read, no slots are shown. Public booking page and request endpoint are rate-limited |
| **Weekly goal** | Counts emails sent or chats booked since Monday in your time zone; progress bar on `/pipeline` |
| **Daily batches** | "Schedule all as daily batch" spreads drafts over business days, capped by `dailyLimit`, staggered through the day |
| **Past chats exclusion** | `metSet()` matches by directory link, LinkedIn URL or name (+ firm) **live**, so anyone met is excluded from ranking-to-draft, scheduling, sending and follow-ups, even if added to People later. CSV and paste importer unchanged |
| **Data export** | `Prepare data file` creates a job, `Check status` polls it, `Download .json` serves it for 24h. Every table is read through an explicit `select`, so passwords, sessions and OAuth tokens are never included |
| **Delete account** | Typed-email confirmation, instant deactivation (signed out everywhere, sends stopped, tokens revoked and removed), hard delete by the cron after 30 days (`deletionScheduledAt`). Signing in during the grace period shows a restore page |

Notes: Gmail's `gmail.send` scope is "sensitive": publishing the app to the public needs Google verification. During development, add yourself as a test user. Resume PDFs are not stored, only extracted facts.

## Known limitations / next steps
- Reply detection is manual; add IMAP polling or Gmail/Outlook OAuth for automatic replies and bounces.
- Resume parsing is heuristic unless an LLM is configured; always review the extracted facts.
- The directory is fictional seed data. Real contacts need a lawful source and consent.
- No rate limiting or email warm-up; add both before sending at volume.
- Add tests for `matching.ts` and `tick()` (both are pure or easily mockable).
