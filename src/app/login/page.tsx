// The front door (Decision 012): the pitch and "Try the demo" on the left, sign-in on the right.
// The live URL sends signed-out visitors here. On phones the demo panel comes first.
import { DemoButton } from "@/components/demo-button";
import { DEMO_DAILY_PER_VISITOR, DEMO_SANDBOX_HOURS } from "@/lib/demo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in · GovForge" };

const SAMPLE = [
  { name: "ChatGPT", level: "High" },
  { name: "Otter.ai", level: "High" },
  { name: "GitHub Copilot", level: "Medium" },
  { name: "Microsoft 365 Copilot", level: "Medium" },
  { name: "Canva AI", level: "Low" },
] as const;

const DOT = { High: "bg-risk-high", Medium: "bg-risk-medium", Low: "bg-risk-low" } as const;

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 md:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col justify-between gap-10 overflow-hidden bg-ink p-8 text-paper md:p-12">
        <div className="ledger-lines absolute inset-0 opacity-[0.07]" aria-hidden />
        <p className="relative font-mono text-xs uppercase tracking-[0.2em] text-paper/60">GovForge</p>

        <div className="relative max-w-md">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-5xl">
            Know every AI tool your people use, and what it&nbsp;risks.
          </h1>
          <p className="mt-6 text-paper/70">
            One register. A consistent first-pass risk assessment in minutes. Reviewed by a human, every time.
          </p>

          <div className="mt-10 border-t border-paper/15 pt-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-paper/60">New here?</p>
            <div className="mt-4">
              <DemoButton />
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-paper/50">
              No sign-up. You get a private sandbox with 5 sample tools and up to {DEMO_DAILY_PER_VISITOR} live AI
              assessments. It&apos;s cleared after {DEMO_SANDBOX_HOURS} hours. Use made-up details only.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2" aria-label="Sample tools in the demo">
              {SAMPLE.map((t) => (
                <li key={t.name} className="flex items-center gap-1.5 text-xs text-paper/70">
                  <span className={`h-1.5 w-1.5 rounded-full ${DOT[t.level]}`} aria-hidden />
                  {t.name}
                  <span className="sr-only">: {t.level} risk</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex gap-4 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/45" aria-hidden>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-risk-high" />High</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-risk-medium" />Medium</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-risk-low" />Low</span>
            </p>
          </div>
        </div>

        <p className="relative font-mono text-xs text-paper/40">v0.1 · build to learn</p>
      </section>

      <section className="flex items-center justify-center bg-paper px-6 py-16">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-3xl text-ink">Sign in</h2>
          <p className="mt-2 text-sm text-ink/60">Accounts are created by your administrator.</p>
          <div className="mt-8">
            <LoginForm />
          </div>
        </div>
      </section>
    </main>
  );
}
