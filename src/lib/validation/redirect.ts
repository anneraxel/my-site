import { z } from "zod";

/** Old web address → new web address (e.g. after a page or product is renamed). */

const path = z
  .string()
  .trim()
  .min(1, "Please enter the old address")
  .max(300, "This address is too long")
  .regex(/^\/[^\s?#]*$/, "Start with / and leave out spaces, ? and #, e.g. /old-page");

export const redirectFormSchema = z
  .object({
    from_path: path
      .refine((v) => v !== "/", "The homepage cannot be redirected")
      .refine((v) => !/^\/(admin|api|_next)(\/|$)/.test(v), "This address belongs to the admin or the system and cannot be redirected"),
    to_path: z
      .string()
      .trim()
      .min(1, "Please enter the new address")
      .max(500, "This address is too long")
      .refine((v) => (v.startsWith("/") && !v.startsWith("//") && !/\s/.test(v)) || /^https:\/\/\S+$/.test(v), "Use a page path like /products or a full https:// link"),
    status_code: z.union([z.literal(301), z.literal(302)]),
  })
  .refine((r) => r.from_path.replace(/\/$/, "") !== r.to_path.replace(/\/$/, ""), {
    message: "The old and new address are the same",
    path: ["to_path"],
  });

export type RedirectFormValues = z.input<typeof redirectFormSchema>;
