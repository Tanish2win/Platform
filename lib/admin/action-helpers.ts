import "server-only";
import { revalidatePath } from "next/cache";
import type { ZodError } from "zod";
import type { Result } from "@/services/admin/result";
import type { ActionState } from "@/lib/validations/auth";

export const stateFrom = (r: Result<unknown>, success: string): ActionState =>
  r.ok ? { success } : { error: r.error, fieldErrors: r.fieldErrors };

export function zodState(error: ZodError): ActionState {
  const fieldErrors: Record<string, string[]> = {};
  for (const i of error.issues) (fieldErrors[String(i.path[0] ?? "form")] ??= []).push(i.message);
  return { error: "Please fix the highlighted fields.", fieldErrors };
}

/** FormData to a plain object; keys listed in `arrays` collect every value (multi-selects, checkbox groups). */
export function formToObject(fd: FormData, arrays: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    if (key.startsWith("$ACTION")) continue;
    out[key] = arrays.includes(key) ? fd.getAll(key).map(String) : fd.get(key);
  }
  for (const k of arrays) out[k] ??= [];
  return out;
}

/** Admin pages are dynamic, but this makes sure the open page re-renders with fresh data after a mutation. */
export const refreshAdmin = () => revalidatePath("/admin", "layout");

export const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
