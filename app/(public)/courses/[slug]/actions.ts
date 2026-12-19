"use server";

import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { allow } from "@/lib/rate-limit";
import type { ActionState } from "@/lib/validations/auth";

/**
 * Free courses only. The database function enroll_free() re-checks everything (signed in, active account,
 * published, effective price of exactly 0), so a tampered form can never enrol someone in a paid course.
 */
export async function enrollFreeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const slug = String(fd.get("slug") ?? "");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { error: "Invalid request." };
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/courses/${slug}`)}`);
  if (!(await allow("enrol", user.id, 10, 60))) return { error: "Too many attempts. Try again in a minute." };

  const { data: course } = await createPublicClient().from("courses").select("id").eq("slug", slug).maybeSingle();
  if (!course) return { error: "This course isn't available." };
  const { error } = await (await createClient()).rpc("enroll_free", { p_course_id: course.id });
  if (error) return { error: "We couldn't enrol you. This course may not be free, or your account may be restricted." };
  redirect(`/learn/${slug}`);
}
