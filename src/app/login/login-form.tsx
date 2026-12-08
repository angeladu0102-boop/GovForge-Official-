"use client";
import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<SignInState, FormData>(signIn, {});

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <label className="flex flex-col gap-2">
        <span className="label">Work email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          required
          className="field"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="label">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
        />
      </label>

      {state.error && (
        <p role="alert" className="callout-error">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} aria-busy={pending} className="btn-primary mt-1 w-full">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
