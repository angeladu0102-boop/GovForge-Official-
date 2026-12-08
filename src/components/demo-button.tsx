"use client";
// "Try the demo" (Decision 012). One click: anonymous sign-in + a private sandbox, then the register.
import { useActionState } from "react";
import { startDemo, type DemoState } from "@/app/login/actions";

export function DemoButton({ variant = "primary" }: { variant?: "primary" | "link" }) {
  const [state, formAction, pending] = useActionState<DemoState>(startDemo, {});

  return (
    <form action={formAction} className="flex flex-col items-start gap-2">
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={variant === "primary" ? "btn-primary btn-demo" : "text-link text-sm disabled:opacity-60"}
      >
        {pending ? "Setting up your sandbox…" : variant === "primary" ? "Try the demo" : "Just looking? Try the demo"}
      </button>
      {state.error && (
        <p
          role="alert"
          className={variant === "primary"
            ? "callout border-risk-high bg-risk-high/25 text-paper" // readable on the dark panel
            : "callout-error"}
        >
          {state.error}
        </p>
      )}
    </form>
  );
}
