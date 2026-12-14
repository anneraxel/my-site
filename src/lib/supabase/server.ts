import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client that acts AS the signed-in staff member (their login is
 * kept in cookies). Every query runs under the database's Row Level Security
 * rules for that person's role, so an editor can never do what only an admin
 * may do, even if a check in the website code were missed.
 *
 * Use it in admin pages and server actions. The public website uses
 * publicDb() (no login) instead, so its pages can be cached.
 */
export async function createServerDb(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  // Checking the login reads the clock (is it expired?). Next.js doesn't allow
  // that while it prepares pages ahead of time, so wait for the real request.
  // (In server actions and during a request this resolves straight away.)
  await io();
  return createServerClient(supabaseUrl(), publishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Pages can't change cookies; the proxy (src/proxy.ts) refreshes the login instead.
        }
      },
    },
  });
}

export function supabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("Supabase is not set up: add NEXT_PUBLIC_SUPABASE_URL to .env.local");
  return url;
}

export function publishableKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("Supabase is not set up: add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local");
  return key;
}
