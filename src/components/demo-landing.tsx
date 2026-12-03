// What a signed-out visitor sees at the live URL (Decision 012): the pitch, "Try the demo", and sign-in.
import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { DEMO_DAILY_PER_VISITOR, DEMO_SANDBOX_HOURS } from "@/lib/demo";

const SAMPLE = [
  { name: "ChatGPT", note: "client contracts in personal accounts", level: "High" },
  { name: "Otter.ai", note: "client calls with financial details", level: "High" },
  { name: "GitHub Copilot", note: "private source code", level: "Medium" },
  { name: "Microsoft 365 Copilot", note: "company-wide, in our tenant", level: "Medium" },
  { name: "Canva AI", note: "public brand assets only", level: "Low" },
] as const;

const DOT = { High: "bg-risk-high", Medium: "bg-risk-medium", Low: "bg-risk-low" } as const;

export function DemoLanding() {
  return (
    <main className="grid min-h-screen grid-cols-1 md:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col justify-between gap-12 overflow-hidden bg-ink p-8 text-paper md:p-12">
        <div className="ledger-lines absolute inset-0 opacity-[0.07]" aria-hidden />
        <p className="relative font-mono text-xs uppercase tracking-[0.2em] text-paper/60">GovForge</p>
        <div className="relative max-w-md">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-5xl">
            Know every AI tool your people use, and what it&nbsp;risks.
          </h1>
          <p className="mt-6 text-paper/70">
            One register. A consistent first-pass risk assessment in minutes. Reviewed by a human, every time.
          </p>
          <div className="mt-10">
            <DemoButton />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-paper/50">
              No sign-up. You get a private sandbox with 5 sample tools, up to {DEMO_DAILY_PER_VISITOR} live AI
              assessments, and it&apos;s cleared after {DEMO_SANDBOX_HOURS} hours. Use made-up details only.
            </p>
          </div>
        </div>
        <p className="relative font-mono text-xs text-paper/40">v0.1 · build to learn</p>
      </section>

      <section className="flex items-center justify-center bg-paper px-6 py-16">
        <div className="w-full max-w-sm">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-moss">What&apos;s inside the demo</p>
          <ul className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
            {SAMPLE.map((t) => (
              <li key={t.name} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{t.name}</p>
                  <p className="text-xs text-ink/55">{t.note}</p>
                </div>
                <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink/70">
                  <span className={`h-2 w-2 rounded-full ${DOT[t.level]}`} aria-hidden />
                  {t.level}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-sm text-ink/60">
            Have an account?{" "}
            <Link href="/login" className="font-medium text-ink underline underline-offset-4 hover:text-moss">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
