# Methodology: Kindred, a cold-emailing tool for Indian startups

## Approach
**The problem as I understood it.** A student with no network wants a few real conversations with founders of Indian startups they would actually want to work at. The hard parts are knowing *who*, knowing *why that person*, writing something that is true rather than templated, and not annoying anyone. The brief gave me Mapped's loop (background, ranked people, profile, email, tracking) and one twist: the pool is my own database of Indian startups.

**What I built.** A full-stack app that (1) turns a CV or a short profile plus targets into editable facts, (2) ranks founders from a curated Indian startup database with a score and a one-line reason, (3) shows a profile view for each, (4) drafts a short email from genuine overlaps that the user edits, (5) sends only a test copy to the user, and (6) tracks status, notes and next step. Founder emails are discovered and checked with free tools, and the cost per 1,000 founders is shown in the UI.

**From minimal brief to product.** I wrote the user's journey first, then made each step work on a real sample before adding polish: profile in, ranking out, draft, test send, tracker. Then I made the risky part safe (founders can never be emailed) and the opaque part transparent (every ranking point and every email status is explained).

## Data sourcing
**How I sourced the database.** I compiled 24 Indian startups (54 founders) from public knowledge and each company's own website, recording sector, stage, HQ, year, a one-line description, topic tags and why it is worth working at. Founder names are public. Education and past employers are included only where widely reported (for example Razorpay's founders at IIT Roorkee) and are editable; where I was unsure I left them blank rather than guess. No site was scraped. Users can add startups and founders in the UI, and the pool grows from there. Because founders and companies change, every record should be checked against the company's site before real outreach.

**How I chose the ones I would want to work at.** A transparent 0-100 Fit Score: engineering-led product (30), a stage where an intern can own real work (Seed/Series A-B 25, Series C+ 18, public or profitable 12), a hard problem domain such as AI, fintech infrastructure, developer tools or data (20), founded 2012 or later (10), and India-based (15). I wanted companies where founders are technical, the problems are real, and the team is small enough that an intern's work ships. The breakdown is shown for every startup so the judgment can be argued with.

## Email-finding method
**Finding.** Candidates from common patterns (`first@`, `first.last@`, `firstlast@`, `flast@`...) on the company domain, ordered by how common each pattern is at small startups. That ordering is an assumption, not a measurement.

**Checking.** Free by default: format check, then DNS to see whether the domain has a mail server and which provider hosts it. That yields **Likely**. Optionally, an SMTP probe (`RCPT TO`, no message sent) preceded by a catch-all test yields **Verified** or **Risky**. Google- and Microsoft-hosted mailboxes and catch-all domains often cannot be confirmed, and the UI says so instead of overclaiming. If DNS is unreachable the result is Unknown, not Invalid. Lookups are rate-limited.

**Cost per 1,000 founders** (editable assumptions in the UI, not vendor quotes): free checks $0; own SMTP probe on a ~$6/month server spread over 10,000 founders ~ $0.60 (₹51); plus a paid verifier for the ~40% uncertain share at ~$0.007 per check ~ $3.40 (₹289) in total; a paid finder database for comparison ~ $50. I would run the free checks first and pay only for the uncertain slice.

## Matching and personalisation
**Ranking.** Each founder gets a score out of 100 from: interest and target-sector overlap (30), shared education (25), shared past company (20), opt-in groups (20), skills fit (12), location (10), stage (10) and a baseline from the Fit Score (15). A small keyword dictionary maps interests, skills and startup tags to canonical topics. It is rule-based and deterministic, so every point can be explained. Rows show the strongest reason in plain words; the profile view shows all of them.

**Keeping each email true and personal.** Only genuine overlaps (shared school, shared employer, interests, skills, opt-in groups) can become the hook. Location, stage and the Fit Score never do. With no overlap, the draft says the sender has been following what the startup builds, citing what it actually does. An open-source model, if enabled, receives only those verified facts and a prompt that forbids inventing claims. The user edits everything before sending.

## Tools and AI used
- **AI-assisted development:** [List only the tools personally used and how their output was reviewed.]
- **In the product:** no paid or hosted AI. Résumé parsing uses `pdf-parse`, `mammoth` and rules; ranking and topic matching are rule-based; drafting defaults to a template engine. Optional: a local open-source model (Llama 3 via Ollama).
- **Core tools:** Next.js, Prisma, MongoDB Atlas, Auth.js, Nodemailer, node-cron, Tailwind, and public DNS. Optional connections and local models are not required to run the core workflow.

## Tech stack and architecture
Next.js 14 (App Router) and TypeScript for UI and API in one deployable; Tailwind for the UI; Prisma with MongoDB Atlas for persistence; Auth.js for accounts; Nodemailer for test sends; node-cron for follow-ups. Pure functions hold the logic that matters (`founderMatch`, `emailFinder`, `sendGuard`, `costs`) so it is testable and explainable. All email goes through one function, `deliver()`, which applies the safe-send guard, so no path can bypass it.

## Costs
**To run:** no paid API is required for the core workflow. An Atlas free tier and free hosting may be sufficient for the sample app, subject to provider limits and availability. Optional: ~$6/month for a VPS if you want SMTP verification, or a local machine for an open-source model. **At scale:** hosting and database costs depend on usage; email checks cost ~$0.60 to ~$3.40 per 1,000 founders under the editable assumptions above; sending at volume needs a mail provider and domain warm-up, which is the main new cost.

## Limitations and trade-offs
- The database is small and hand-curated by design: a working end-to-end flow on a real sample over a big list. Founder education and employer data is sparse.
- DNS mode confirms the domain, not the mailbox. SMTP mode needs port 25 and cannot see inside hosted mailboxes or catch-all domains.
- Reply and bounce detection are manual; there is no inbox access.
- Interest inference from résumés is keyword-based and can miss nuance; every inferred fact is editable.
- I cut real sending on purpose. The brief forbids emailing founders, so test mode is the default and sample founders are always redirected.

## Beyond the product (brownie points)
**What I would add.** Inbox connection for automatic reply and bounce detection; a "why now" signal per startup (hiring posts, launches, open-source activity) feeding the rank; a shared, consented founder database that improves with use; A/B tests on subjects; a browser extension to capture a founder from LinkedIn or a company page.

**How I would engineer it to scale.** Move to Postgres and a job queue for sends and verification; per-domain and per-user rate limits and warm-up; a verification cache so each domain and address is checked once; deliverability monitoring; per-tenant isolation and consent records for the contact data.

**How I would shape the direction.** Stay narrow and trustworthy: a student with no network gets one real conversation with a founder, and the quality of the first email is the product. Success is replies and meetings, not emails sent, so I would cap volume, require genuine hooks, and never automate pretending to know someone.
