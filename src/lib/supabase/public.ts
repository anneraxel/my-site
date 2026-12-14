import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client for the PUBLIC website's cached reads.
 *
 * It uses the publishable key and never a login, so the database's Row Level
 * Security rules only let it see what any visitor may see: published
 * products and pages, visible categories, collections and menu links, and
 * the live site settings. It never sees drafts, enquiries or accounts.
 *
 * Cookies are not used, which is what lets Next.js cache these reads.
 */
let client: SupabaseClient | null = null;

export function publicDb(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase is not set up: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local");
  }
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** Reads every row of a query, 1000 at a time (Supabase's per-request limit). */
export async function selectAll<T>(table: string, orderBy: string[] = ["id"]): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    // A stable, unique order so no row is skipped or repeated between pages.
    let query = publicDb().from(table).select("*");
    for (const column of orderBy) query = query.order(column);
    const { data, error } = await query.range(from, from + 999);
    if (error) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}
