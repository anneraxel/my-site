import type { z } from "zod";
import type { ImageData } from "@/lib/data/media";

/**
 * Shared shape for every admin action's answer, so the admin screens can show
 * one consistent success / not-connected / error message.
 */
export type ActionResult =
  | { ok: true; message: string; id?: string; images?: ImageData[] }
  | {
      ok: false;
      message: string;
      notConnected?: boolean;
      fieldErrors?: Record<string, string>;
      /** Set when something new was created even though a later step failed. */
      id?: string;
    };

/** Phase 3: checks passed, but there is no database yet. */
export function notConnected(what = "Not saved yet"): ActionResult {
  return { ok: false, notConnected: true, message: `${what}: the database is connected in Phase 4. Everything you entered is valid.` };
}

export function invalid(error: z.ZodError): ActionResult {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[issue.path.join(".") || "form"] ??= issue.message;
  return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
}

export function failed(message: string): ActionResult {
  return { ok: false, message };
}
