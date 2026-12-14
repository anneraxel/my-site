"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/lib/actions/admin-session";
import { buttonClasses } from "@/components/ui/button";

const inputClass =
  "mt-1 h-11 w-full rounded-[var(--radius-control)] border border-line bg-background px-3 text-sm font-normal text-foreground focus:border-primary focus:outline-2 focus:outline-primary/30";

/** Email + password form for the admin login page. */
export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: null, email: "" });

  return (
    <form action={action} className="space-y-3" noValidate>
      {state.error && (
        <p role="alert" className="rounded-[var(--radius-control)] bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm font-bold text-foreground">
        Email
        <input
          type="email"
          name="email"
          required
          autoComplete="username"
          defaultValue={state.email}
          key={state.email}
          className={inputClass}
        />
      </label>
      <label className="block text-sm font-bold text-foreground">
        Password
        <input type="password" name="password" required autoComplete="current-password" className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={buttonClasses("primary", "md", "w-full")}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
