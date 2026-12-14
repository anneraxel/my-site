import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { getBranding } from "@/lib/data/settings";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign in" };

/** /admin/login */
export default function LoginPage(props: PageProps<"/admin/login">) {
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
  const next = typeof params.next === "string" ? params.next : "/admin";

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

      <LoginForm next={next} />
    </div>
  );
}
