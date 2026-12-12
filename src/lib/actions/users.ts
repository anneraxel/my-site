"use server";

import { requireRole, type Session } from "@/lib/auth";
import { getAdminUser, getAdminUsers, type AdminUser } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { changeRoleSchema, inviteUserSchema, setActiveSchema } from "@/lib/validation/team";
import { failed, invalid, notConnected, type ActionResult } from "./result";

/**
 * Users & roles (owner only). Role checked and input validated on the server.
 * The same rules are enforced again by the database in Phase 4
 * (public.guard_profile_changes): nobody changes their own role or account,
 * and there is always at least one active owner.
 * NOT CONNECTED (Phase 3): nothing is stored and no email is sent. Phase 4
 * sends invitations with the Supabase secret key, on the server only.
 */

async function target(session: Session, id: unknown): Promise<AdminUser | ActionResult> {
  const parsed = idSchema.safeParse(id);
  const user = parsed.success ? await getAdminUser(parsed.data) : null;
  if (!user) return failed("That account could not be found.");
  if (user.email === session.email) return failed("You cannot change your own role or account. Ask another owner.");
  return user;
}

async function isLastActiveOwner(user: AdminUser): Promise<boolean> {
  if (user.role !== "owner" || !user.isActive) return false;
  return !(await getAdminUsers()).some((u) => u.id !== user.id && u.role === "owner" && u.isActive);
}

const LAST_OWNER = "There must always be at least one active owner. Make someone else an owner first.";

export async function inviteUser(input: unknown): Promise<ActionResult> {
  await requireRole("owner");
  const parsed = inviteUserSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if ((await getAdminUsers()).some((u) => u.email === parsed.data.email)) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { email: "This person already has an account" } };
  }
  return notConnected("Invitation not sent");
}

export async function changeUserRole(input: unknown): Promise<ActionResult> {
  const session = await requireRole("owner");
  const parsed = changeRoleSchema.safeParse(input);
  if (!parsed.success) return failed("Please choose a role.");
  const user = await target(session, parsed.data.id);
  if ("ok" in user) return user;
  if (parsed.data.role !== "owner" && (await isLastActiveOwner(user))) return failed(LAST_OWNER);
  return notConnected("Role not changed");
}

export async function setUserActive(input: unknown): Promise<ActionResult> {
  const session = await requireRole("owner");
  const parsed = setActiveSchema.safeParse(input);
  if (!parsed.success) return failed("Something went wrong. Please try again.");
  const user = await target(session, parsed.data.id);
  if ("ok" in user) return user;
  if (!parsed.data.is_active && (await isLastActiveOwner(user))) return failed(LAST_OWNER);
  return notConnected(parsed.data.is_active ? "Not activated" : "Not deactivated");
}

export async function removeUser(id: unknown): Promise<ActionResult> {
  const session = await requireRole("owner");
  const user = await target(session, id);
  if ("ok" in user) return user;
  if (await isLastActiveOwner(user)) return failed(LAST_OWNER);
  return notConnected("Account not removed");
}
