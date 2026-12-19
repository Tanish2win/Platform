"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { allow } from "@/lib/rate-limit";
import { formToObject, zodState } from "@/lib/admin/action-helpers";
import { avatarPath, emailSchema, passwordChangeSchema, profileSchema } from "@/lib/validations/settings";
import type { ActionState } from "@/lib/validations/auth";

export async function updateProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user } = await requireUser();
  const p = profileSchema.safeParse(formToObject(fd));
  if (!p.success) return zodState(p.error);
  const sb = await createClient();
  const { error } = await sb.from("profiles").update({ full_name: p.data.fullName, phone: p.data.phone }).eq("id", user.id);
  if (error) { console.error("[settings]", error.message); return { error: "Couldn't save your profile. Please try again." }; }
  revalidatePath("/dashboard", "layout");
  return { success: "Profile saved." };
}

/** The browser uploads the image straight to storage (RLS limits writes to the user's own folder); this records the path. */
export async function setAvatarAction(path: string): Promise<ActionState> {
  const { user } = await requireUser();
  if (!avatarPath(user.id).test(path)) return { error: "Invalid image." };
  const sb = await createClient();
  const { error } = await sb.from("profiles").update({ avatar_path: path }).eq("id", user.id);
  if (error) return { error: "Couldn't save your picture." };
  revalidatePath("/dashboard", "layout");
  return { success: "Profile picture updated." };
}

export async function changeEmailAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user } = await requireUser();
  const p = emailSchema.safeParse(formToObject(fd));
  if (!p.success) return zodState(p.error);
  if (p.data.email === user.email?.toLowerCase()) return { error: "That is already your email address." };
  if (!(await allow("email-change", user.id, 5, 3600))) return { error: "Too many attempts. Try again later." };
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const sb = await createClient();
  const { error } = await sb.auth.updateUser({ email: p.data.email }, { emailRedirectTo: `${origin}/auth/callback?next=/dashboard/settings` });
  if (error) return { error: "We couldn't start the email change. Check the address and try again." };
  return { success: "Check your inbox. Open the confirmation link we sent to finish the change." };
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user } = await requireUser();
  const p = passwordChangeSchema.safeParse(formToObject(fd));
  if (!p.success) return zodState(p.error);
  if (!user.email) return { error: "This account has no email on file." };
  if (!(await allow("password-change", user.id, 5, 900))) return { error: "Too many attempts. Try again in a few minutes." };
  const sb = await createClient();
  // Re-verify the current password so a hijacked session alone can't change it.
  const check = await sb.auth.signInWithPassword({ email: user.email, password: p.data.currentPassword });
  if (check.error) return { fieldErrors: { currentPassword: ["Incorrect password."] }, error: "Your current password is incorrect." };
  const { error } = await sb.auth.updateUser({ password: p.data.newPassword });
  if (error) return { error: "We couldn't update your password. Choose a different one and try again." };
  return { success: "Password updated." };
}
