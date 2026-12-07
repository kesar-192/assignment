# Proofr submission: draft answers

Personal details and items in [BRACKETS] need your review before submitting.

## About you
- **Full name:** Kesar Rai
- **Email (same one you applied with):** [your email]
- **Phone / WhatsApp:** [your number]
- **College / university:** Ramanujan College, University of Delhi
- **Year of study or graduation year:** 3rd year, B.Voc Software Development (batch 2024-2027, graduating 2027)
- **LinkedIn:** [your LinkedIn URL]
- **GitHub:** [https://github.com/sakshikaryteck-sketch or https://github.com/roy-muskan19, whichever holds this repo]

## Your submission
- **Link to your tool:** https://github.com/kesar-192/assignment (source repository; no hosted demo link is configured)
- **GitHub repository:** https://github.com/kesar-192/assignment
- **Methodology doc:** Create a Google Doc from [docs/METHODOLOGY.md](METHODOLOGY.md), then set Share > General access > Anyone with the link > Viewer and paste that Google Docs URL here.

**Your startup database: how many startups in India, how sourced, how did you decide?**
24 Indian startups and 54 founders, hand-curated from public company and founder information. The seed data records each company's sector, stage, HQ, founding year, tags, and why it may be a good place to work. Founder education and previous employers are included only where publicly reported; unknown details are left blank. The 0–100 Fit Score is transparent: engineering-led product (30), stage (12–25), hard-problem domain (20), founded in 2012 or later (10), and India-based (15). The tool also lets users add startups and founders. Records should be checked against current public sources before outreach.

**How would you find founder emails, check them, and what would it cost per 1,000 founders?**
Generate candidates from common patterns (`first@`, `first.last@`, `firstlast@`, `flast@`, and others), ordered by an assumed frequency. Free checks validate syntax and use DNS to check for a mail server; the result is "Likely," not proof that a mailbox exists. Optional SMTP `RCPT TO` probes plus a catch-all test send no email; hosted Google/Microsoft and catch-all domains may remain uncertain. At the editable default assumptions, cost per 1,000 is $0 for pattern/DNS checks, about $0.60 (₹51) for an SMTP probe using a $6/month VPS spread over 10,000 founders, or about $3.40 (₹289) total for that probe plus paid verification of 40% at $0.007/check. A paid finder database is about $50 for comparison. Estimates only, not vendor quotes.

**Which AI tools did you use, and how?**
[List only the AI tools you personally used and how you reviewed their output.] Inside the product there is no paid or hosted AI dependency: résumé parsing, ranking, topic matching, and default drafting are rule-based. A local open-source model via Ollama is optional and receives only verified facts.

**What tech stack did you use?**
Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma with MongoDB Atlas, Auth.js, Nodemailer, node-cron, pdf-parse and mammoth for résumé files, and public DNS for email checks. The core product needs no paid API keys; Google/Microsoft connections, SMTP, and a local Ollama model are optional.

**Optional: how would you go beyond this product?**
Inbox connection for automatic reply and bounce detection; a "why now" signal per startup (hiring, launches) feeding the ranking; a verification cache and queue to scale; subject-line experiments. As founder I'd stay narrow: help a student with no network get one real conversation with a founder, measure replies and meetings rather than emails sent, and require a genuine hook in every email.

- **Portfolio:** [links to your best projects, e.g. your deployed sites]
- **Approximate hours spent:** [your real number]

## A bit about you
- **A show you like:** [yours]
- **Favourite protagonist and why:** [yours]
- **Top three shows:** [yours]
- **Anything else:** [optional]
- **Confirmation checkbox:** tick only if the work is yours. You must be able to explain and extend every part of this code, so read it and run it before you submit.
