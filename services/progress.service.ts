import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ProgressInput = { lessonId: string; position?: number; completed?: boolean };
export type ProgressResult = { ok: true } | { ok: false; status: 403 | 500 };

/**
 * Upserts a student's progress as THEMSELVES, so Postgres RLS (can_access_lesson) decides whether the
 * write is allowed. Only provided fields are written: a position update never resets "completed".
 */
export async function saveProgress(sb: SupabaseClient, userId: string, input: ProgressInput): Promise<ProgressResult> {
  const row: Record<string, unknown> = { user_id: userId, lesson_id: input.lessonId };
  if (input.position !== undefined) row.last_position_seconds = input.position;
  if (input.completed !== undefined) row.completed = input.completed;
  const { error } = await sb.from("lesson_progress").upsert(row, { onConflict: "user_id,lesson_id" });
  if (!error) return { ok: true };
  if (error.code === "42501" || /row-level security/i.test(error.message)) return { ok: false, status: 403 };
  console.error("[progress]", error.code, error.message);
  return { ok: false, status: 500 };
}
