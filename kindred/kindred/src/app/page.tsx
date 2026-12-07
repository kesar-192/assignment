import Link from "next/link";
import Logo from "@/components/Logo";
import Faq from "@/components/Faq";

const SAMPLE = [
  ["Aadit Palicha", "Co-founder", "Zepto", "Studied at Stanford", "+2"],
  ["Harshil Mathur", "Co-founder", "Razorpay", "Interest: fintech", "+3"],
  ["Tanmai Gopal", "Co-founder", "Hasura", "Interest: open source", "+2"],
  ["Prukalpa Sankar", "Co-founder", "Atlan", "Skills: Python, SQL", "+2"],
];

export default function Landing() {
  return (
    <div className="backdrop min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-6 text-sm font-medium">
          <a href="#how" className="hidden hover:text-royal sm:block">How it works</a>
          <a href="#faq" className="hidden hover:text-royal sm:block">FAQ</a>
          <Link href="/signin" className="hover:text-royal">Sign in</Link>
          <Link href="/signup" className="btn-primary">Try it out</Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-4xl px-6 pb-16 pt-14 text-center">
          <h1 className="text-balance text-5xl font-medium leading-[1.05] sm:text-6xl">AI-Powered Outreach for Networking &amp; Recruiting</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-ink/70">
            Kindred ranks Indian startup founders against your background, explains why each one is relevant, and drafts a short email built only from what you genuinely have in common. Free to run, and safe by default: test sends go to you, never to a founder.
          </p>
          <Link href="/signup" className="btn-primary mt-8 px-7 py-3 text-base">Try it out</Link>

          <div className="card mx-auto mt-14 max-w-3xl overflow-hidden text-left" aria-label="Example of a ranked contact list">
            <div className="flex items-baseline justify-between border-b border-periwinkle-200 px-5 py-3">
              <p className="font-serif text-lg">Founders ranked for you</p>
              <p className="muted">24 startups in the sample</p>
            </div>
            <ul>
              {SAMPLE.map(([n, r, f, tie, extra], i) => (
                <li key={n} className="flex items-center gap-4 border-b border-periwinkle-100 px-5 py-3.5 last:border-0">
                  <span className="w-5 text-sm text-ink/40">{i + 1}</span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-periwinkle-200 text-xs font-semibold text-royal-dark">{n.split(" ").map((x) => x[0]).join("")}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{n}</span><span className="block truncate text-sm text-ink/60">{r} at {f}</span></span>
                  <span className="chip">{tie}</span>
                  <span className="w-6 text-sm text-ink/50">{extra}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-8 px-6 py-16">
          <h2 className="text-center text-4xl font-medium">From resume to coffee chat in three steps</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <div className="card p-6">
              <h3 className="text-2xl">1. Add your background</h3>
              <p className="mt-2 text-ink/70">Upload a PDF, DOCX or TXT résumé, or fill in a short profile, and say what kind of startup you want.</p>
              <div className="mt-5 flex flex-wrap gap-2">{["University of Delhi", "Next.js", "Python", "Fintech", "AI", "Bengaluru"].map((c) => <span key={c} className="chip">{c}</span>)}</div>
            </div>
            <div className="card p-6">
              <h3 className="text-2xl">2. Find relevant contacts</h3>
              <p className="mt-2 text-ink/70">See founders ranked, each with a plain-English reason why they're relevant.</p>
              <ul className="mt-5 space-y-2 text-sm">{SAMPLE.slice(0, 3).map(([n, , f, tie]) => <li key={n} className="flex justify-between gap-2"><span>{n}, {f}</span><span className="text-royal-dark">{tie}</span></li>)}</ul>
            </div>
            <div className="card p-6">
              <h3 className="text-2xl">3. Review and send</h3>
              <p className="mt-2 text-ink/70">Edit each draft and test-send it to yourself. Nothing reaches a founder.</p>
              <div className="mt-5 rounded-xl bg-periwinkle-50 p-3 text-sm text-ink/80">
                <p className="font-medium">Interest in fintech | Quick question from Demo (Delhi University)</p>
                <p className="mt-1 line-clamp-3">Hi Harshil, I've been following Razorpay's work in fintech, an area I'm keen on. Would you be open to a 15-20 minute chat about your path as co-founder?</p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-8 px-6 py-16">
          <h2 className="mb-8 text-center text-4xl font-medium">Questions</h2>
          <Faq />
        </section>

        <section className="px-6 pb-20 text-center">
          <h2 className="text-4xl font-medium">Upload your resume and see your map.</h2>
          <Link href="/signup" className="btn-primary mt-6 px-7 py-3 text-base">Get started</Link>
        </section>
      </main>

      <footer className="border-t border-periwinkle-300/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-ink/60">
          <Logo />
          <p>Built with open-source tools. Startup and founder data is compiled from public sources: verify before use.</p>
        </div>
      </footer>
    </div>
  );
}
