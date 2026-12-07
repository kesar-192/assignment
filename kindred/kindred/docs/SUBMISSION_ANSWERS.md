# Proofr submission: answers to paste into the form

Items in [BRACKETS] are things only you know. Fill them in truthfully before submitting.

## About you
- **Full name:** Kesar Rai
- **Email (same one you applied with):** [your email]
- **Phone / WhatsApp:** [your number]
- **College / university:** Ramanujan College, University of Delhi
- **Year of study or graduation year:** 3rd year, B.Voc Software Development (batch 2024-2027, graduating 2027)
- **LinkedIn:** [your LinkedIn URL]
- **GitHub:** [https://github.com/sakshikaryteck-sketch or https://github.com/roy-muskan19, whichever holds this repo]

## Your submission
- **Link to your tool:** [hosted link, or the GitHub link; the README has setup steps]
- **GitHub repository:** [repo URL]
- **Methodology doc:** [paste docs/METHODOLOGY.md into a Google Doc, then Share > Anyone with the link > Viewer]

**Your startup database: how many startups in India, how sourced, how did you decide?**
I collected 24 Indian startups [update this number if you add more] with their public founder names. I compiled them from public knowledge of the Indian ecosystem and checked the company domains against each company's own website [only say this once you have done it]. Each startup gets a 0-100 fit score from a simple rubric: engineering-led product (30), a stage where an intern can own real work (up to 25), hard problem domains like AI, fintech infrastructure, developer tools and data (20), founded 2012 or later (10), India-based (15). Those are the companies I would want to work at: technical founders, real engineering problems, and small enough teams that an intern's work ships. The database is a starter set designed to be extended and re-scored.

**How would you find founder emails, check them, and what would it cost per 1,000 founders?**
Generate candidates from common patterns on the company domain (first@, first.last@, flast@ and so on). Verify each with an MX lookup, a catch-all probe using a random mailbox, and an SMTP RCPT TO check that never sends a message. Results are labelled Verified, Risky (catch-all domain), Invalid or Unknown, and only Verified or Risky emails go into outreach. Cost is mostly compute: a small VPS with port 25 open is about $5-10 a month, and a paid verification API for the 30-50% of ambiguous results adds roughly $2-5 per 1,000 addresses. My estimate is about $2-6 per 1,000 founders. These are estimates I have not measured, and vendor prices change. Anything that bounces is caught at send time and retried on the next weekday.

**Which AI tools did you use, and how?**
[Write this truthfully in your own words.] Suggested: I used Claude to scaffold the project structure and first drafts of the code, then I [reviewed / ran / changed ...] it. Inside the product, open-weight Llama 3 (via Ollama or Groq) writes the cold email from the verified shared connection, with a template fallback when no model is available. The model only receives facts from the profile and directory, and the user edits every draft before it sends.

**What tech stack did you use?**
Next.js 14 (App Router) with TypeScript and Tailwind CSS; Prisma with SQLite (switchable to PostgreSQL); Auth.js (NextAuth) with credentials and optional Google; pdf-parse for resumes; Nodemailer over SMTP; node-cron for follow-ups; Llama 3 / Mistral through Ollama, Groq or Hugging Face. All open source.

**Optional: how would you go beyond this product?**
Automatic reply and bounce detection through IMAP or webhooks; a "why this person" explanation on every draft; founder signals such as hiring posts and open-source activity feeding the ranking; sending caps and domain warm-up; subject-line experiments. As founder I would stay narrow: help a student with no network get one real conversation with a founder, and make the quality of the first email the product.

- **Portfolio:** [links to your best projects, e.g. your deployed sites]
- **Approximate hours spent:** [your real number]

## A bit about you
- **A show you like:** [yours]
- **Favourite protagonist and why:** [yours]
- **Top three shows:** [yours]
- **Anything else:** [optional]
- **Confirmation checkbox:** tick only if the work is yours. You must be able to explain and extend every part of this code, so read it and run it before you submit.
