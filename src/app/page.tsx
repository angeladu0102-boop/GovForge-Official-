import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { LocalDate } from "@/components/local-date";
import { RiskBadge } from "@/components/risk-badge";
import { getCurrentMember } from "@/lib/auth";
import type { RegisterRisk } from "@/lib/register";
import { listRegister } from "@/lib/tools-db";

export default function Home() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="page-main">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-moss">AI tool register</p>
            <h1 className="page-title mt-1">Your register</h1>
          </div>
          <Link href="/tools/new" className="btn-primary">Add tool</Link>
        </div>
        <Suspense fallback={<div className="skeleton mt-8 h-40" />}>
          <Register />
        </Suspense>
      </main>
    </div>
  );
}

async function Register() {
  const member = await getCurrentMember();
  if (!member) return null;
  const tools = await listRegister(); // sorted High → Medium → Low → no level; never calls the AI

  if (tools.length === 0) {
    return (
      <div className="panel mt-8 flex flex-col items-center px-6 py-16 text-center">
        <p className="section-title">No AI tools yet</p>
        <p className="mt-2 max-w-sm text-sm text-ink-3">Start with the one your team uses most. It takes about a minute.</p>
        <Link href="/tools/new" className="btn-primary mt-6">Add your first tool</Link>
      </div>
    );
  }

  return (
    <div className="mt-8 overflow-x-auto">
      <table className="data-table min-w-[760px]">
        <thead>
          <tr>
            <th>Tool</th>
            <th>Team</th>
            <th>Owner</th>
            <th>Risk</th>
            <th>Last assessed</th>
            <th>Added</th>
            <th>Last updated</th>
          </tr>
        </thead>
        <tbody>
          {tools.map((t) => (
            <tr key={t.id}>
              <td className="min-w-44">
                <Link href={`/tools/${t.id}`} className="font-medium text-ink underline-offset-4 hover:text-moss hover:underline">{t.name}</Link>
                {t.vendor && <span className="mt-0.5 block text-xs text-ink-3">{t.vendor}</span>}
              </td>
              <td className="text-ink-2">{t.team ?? "—"}</td>
              <td className="whitespace-nowrap text-ink-2">{t.ownerName}</td>
              <td><RiskCell risk={t.risk} /></td>
              <td className="meta whitespace-nowrap leading-5">
                {t.risk.kind === "not_assessed" ? "—" : <LocalDate iso={t.risk.assessedAt} />}
              </td>
              <td className="meta whitespace-nowrap leading-5"><LocalDate iso={t.createdAt} /></td>
              <td className="meta whitespace-nowrap leading-5"><LocalDate iso={t.updatedAt} withTime /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RiskCell({ risk }: { risk: RegisterRisk }) {
  if (risk.kind === "not_assessed") return <Muted>Not assessed</Muted>;
  return (
    <div className="flex flex-col items-start gap-1.5">
      {risk.kind === "assessed" ? <RiskBadge level={risk.level} size="sm" /> : <Muted>Not enough info</Muted>}
      {risk.kind === "assessed" && risk.overridden && (
        <span className="text-xs text-ink-3">Reviewer override · AI/rules: {risk.ruleLevel}</span>
      )}
      {risk.outOfDate && (
        <span className="tag-warning">Out of date</span>
      )}
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="meta whitespace-nowrap leading-5">{children}</span>;
}
