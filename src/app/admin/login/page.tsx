import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ADMIN_PREVIEW_ENABLED, getSession, ROLE_LABELS, APP_ROLES } from "@/lib/auth";
import { getBranding } from "@/lib/data/settings";
import { previewSignIn } from "@/lib/actions/admin-session";
import { buttonClasses } from "@/components/ui/button";
import { AdminIcon } from "@/components/admin/admin-icons";

export const metadata: Metadata = { title: "Sign in" };

const ROLE_HELP = {
  owner: "Everything, including inviting and removing team members.",
  admin: "Everything except managing team members.",
  editor: "Products, pages and pictures. Cannot delete, change settings or see enquiries.",
} as const;

/** /admin/login */
export default function LoginPage(props: PageProps<"/admin/login">) {
  // Until Phase 4 the admin does not exist on the public website.
  if (!ADMIN_PREVIEW_ENABLED) notFound();
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-background" />}>
          <LoginCard searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function LoginCard({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const [session, params, { settings, logo }] = await Promise.all([getSession(), searchParams, getBranding()]);
  if (session) redirect("/admin");

  const inputClass =
    "h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 text-sm text-muted";

  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-background p-6 shadow-sm shadow-black/5 sm:p-8">
      <div className="mb-6 flex flex-col items-center text-center">
        {logo ? (
          <Image src={logo.src} alt={settings.site_name} width={logo.width ?? 140} height={logo.height ?? 48} unoptimized={logo.isSvg} className="h-12 w-auto" />
        ) : (
          <span className="font-heading text-2xl font-bold text-primary">{settings.site_name}</span>
        )}
        <h1 className="mt-4 font-heading text-xl font-bold text-foreground">Sign in to the admin</h1>
      </div>

      {params.signed_out && (
        <p role="status" className="mb-4 rounded-[var(--radius-control)] bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          You have signed out.
        </p>
      )}
      {params.error && (
        <p role="alert" className="mb-4 rounded-[var(--radius-control)] bg-red-50 px-4 py-3 text-sm text-red-800">
          Something went wrong. Please choose an account again.
        </p>
      )}

      {/* PHASE 4: real email + password sign-in with Supabase. Shown now so the design can be checked. */}
      <fieldset disabled className="space-y-3">
        <legend className="sr-only">Email and password (not connected yet)</legend>
        <label className="block text-sm font-bold text-foreground">
          Email
          <input type="email" className={`mt-1 ${inputClass}`} placeholder="you@vmom.sg" />
        </label>
        <label className="block text-sm font-bold text-foreground">
          Password
          <input type="password" className={`mt-1 ${inputClass}`} />
        </label>
        <button type="button" className={buttonClasses("primary", "md", "w-full")}>
          Sign in
        </button>
      </fieldset>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted">
        <AdminIcon name="lock" size={14} /> Not connected yet: real sign-in is added in Phase 4.
      </p>

      <div className="mt-6 border-t border-line pt-6">
        <h2 className="font-heading text-base font-bold text-foreground">Preview on this computer</h2>
        <p className="mt-1 text-sm text-muted">
          Try the admin as one of these sample accounts. This only works on your computer, never on the public website.
        </p>
        <div className="mt-4 space-y-2">
          {[...APP_ROLES].reverse().map((role) => (
            <form key={role} action={previewSignIn}>
              <input type="hidden" name="role" value={role} />
              <button
                type="submit"
                className="w-full rounded-[var(--radius-control)] border border-line px-4 py-3 text-left transition-colors hover:border-primary hover:bg-primary-soft"
              >
                <span className="block text-sm font-bold text-primary">Continue as {ROLE_LABELS[role]}</span>
                <span className="block text-xs text-muted">{ROLE_HELP[role]}</span>
              </button>
            </form>
          ))}
        </div>
      </div>
    </div>
  );
}
