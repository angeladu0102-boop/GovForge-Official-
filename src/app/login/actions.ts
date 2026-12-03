"use server";
// Server actions: functions that run on the server when a form is submitted.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { error?: string; email?: string };

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Log the real reason on the server (visible in the Terminal running npm run dev),
    // but show users one generic message.
    console.error("[signIn] Supabase error:", error.status, error.code, error.message);
    // Same message for wrong email or wrong password, so attackers can't
    // learn which emails have accounts.
    return { error: "Email or password is incorrect", email };
  }
  redirect("/");
}

export type DemoState = { error?: string };

/**
 * "Try the demo" (Decision 012): sign in as an anonymous Supabase user, then create that
 * user's own private sandbox org with the sample tools. No email, no password.
 */
export async function startDemo(): Promise<DemoState> {
  const supabase = await createClient();

  const { error: signInError } = await supabase.auth.signInAnonymously();
  if (signInError) {
    console.error("[startDemo] anonymous sign-in failed:", signInError.status, signInError.code, signInError.message);
    return { error: "The demo is unavailable right now. Please try again in a minute." };
  }

  const { error: sandboxError } = await supabase.rpc("create_demo_sandbox");
  if (sandboxError) {
    console.error("[startDemo] sandbox setup failed:", sandboxError.code, sandboxError.message);
    await supabase.auth.signOut();
    return { error: "We couldn't set up your demo. Please try again." };
  }
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/"); // the home page shows sign-in and "Try the demo"
}
