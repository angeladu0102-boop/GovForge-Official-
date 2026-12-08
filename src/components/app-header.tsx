import Link from "next/link";
import { Suspense } from "react";
import { getCurrentMember } from "@/lib/auth";
import { signOut } from "@/app/login/actions";

export function AppHeader() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="font-display text-xl font-medium tracking-tight text-ink">GovForge</Link>
        <Suspense fallback={<span className="skeleton h-4 w-32" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}

async function UserMenu() {
  const member = await getCurrentMember();

  return (
    <div className="flex items-center gap-3 text-sm sm:gap-4">
      {member?.isDemo ? (
        <span className="flex items-center gap-2 text-ink-3">
          <span className="tag-draft">Demo sandbox</span>
          <span className="hidden md:inline">Private to you · cleared after 24 hours</span>
        </span>
      ) : member ? (
        <span className="hidden text-ink-3 sm:inline">
          Signed in as <span className="font-medium text-ink">{member.displayName}</span>
        </span>
      ) : (
        // Signed in but not in an organization: explain instead of redirecting
        // (redirecting caused a loop with proxy.ts in T0).
        <span className="text-risk-high">Your account isn&apos;t linked to an organization yet.</span>
      )}
      <form action={signOut}>
        <button type="submit" className="btn-secondary btn-sm">{member?.isDemo ? "Leave demo" : "Sign out"}</button>
      </form>
    </div>
  );
}
