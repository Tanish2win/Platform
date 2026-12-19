import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** Validated user (token checked with Supabase Auth), or null. */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
});

export const getProfile = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles").select("id, full_name, avatar_path, status").eq("id", user.id).single();
  return data;
});

/** Server-side guard: signed in AND account active. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  const profile = await getProfile();
  if (!profile || profile.status !== "active") redirect("/login?error=suspended");
  return { user, profile };
}

/** Server-side guard: admin role is checked in Postgres via is_admin(), never from client data. */
export async function requireAdmin() {
  const { user, profile } = await requireUser();
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");
  return { user, profile };
}
