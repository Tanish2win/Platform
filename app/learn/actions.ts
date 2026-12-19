"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/admin/action-helpers";
import { allow } from "@/lib/rate-limit";
import { saveProgress } from "@/services/progress.service";
import type { ActionState } from "@/lib/validations/auth";

export async function setLessonCompleteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user } = await requireUser();
  const lessonId = fd.get("lessonId"), completed = fd.get("completed") === "true";
  if (!isUuid(lessonId)) return { error: "Invalid request." };
  if (!(await allow("progress", user.id, 240, 60))) return { error: "Slow down a little and try again." };
  const r = await saveProgress(await createClient(), user.id, { lessonId, completed });
  if (!r.ok) return { error: r.status === 403 ? "You don't have access to this lesson." : "Couldn't save your progress. Please try again." };
  revalidatePath("/learn", "layout");
  revalidatePath("/dashboard", "layout");
  return {};
}
