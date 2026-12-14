"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { sessionFor } from "@/lib/auth";
import { createServerDb } from "@/lib/supabase/server";

export interface SignInState {
  error: string | null;
  email: string;
}

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  password: z.string().min(1, "Enter your password").max(200),
});

/** Only go back to a page inside the admin (never to another website). */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/admin") && !next.startsWith("//") && !next.startsWith("/admin/login") ? next : "/admin";
}

/** Email + password sign-in (Supabase Auth). */
export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "");
  const parsed = signInSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const db = await createServerDb();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) {
    const tooMany = error.status === 429 || error.code === "over_request_rate_limit";
    return {
      error: tooMany
        ? "Too many sign-in attempts. Please wait a few minutes and try again."
        : "That email and password don't match. Please try again.",
      email,
    };
  }

  // The password was right; is this account switched on?
  const session = await sessionFor(db);
  if (!session) {
    await db.auth.signOut();
    return {
      error: "Your account isn't switched on yet. Ask the site owner to activate it on the Users page.",
      email,
    };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  const db = await createServerDb();
  await db.auth.signOut();
  redirect("/admin/login?signed_out=1");
}
