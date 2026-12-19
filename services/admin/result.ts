import type { SupabaseClient } from "@supabase/supabase-js";

export type Db = SupabaseClient;
export type Result<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = (error: string, fieldErrors?: Record<string, string[]>): Result<never> => ({ ok: false, error, fieldErrors });

type PgError = { code?: string; message: string; details?: string | null } | null;

/** Turns Postgres errors into messages an admin can act on, without leaking internals. */
export function dbError(error: NonNullable<PgError>, hints: { unique?: string; reference?: string } = {}): Result<never> {
  if (error.code === "23505") return fail(hints.unique ?? "That value is already in use.");
  if (error.code === "23503") return fail(hints.reference ?? "This item is still referenced elsewhere.");
  if (error.code === "23514") return fail("One of the values is outside the allowed range.");
  console.error("[admin-db]", error.code, error.message);
  return fail("Something went wrong saving that. Please try again.");
}
