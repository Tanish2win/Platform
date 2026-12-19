import type { z } from "zod";
import { resourceSchema } from "@/lib/validations/admin";
import { dbError, fail, ok, type Db, type Result } from "./result";

type ResourceInput = z.infer<typeof resourceSchema>;

/** A lesson must belong to the course the resource is attached to. */
async function checkLesson(db: Db, input: ResourceInput): Promise<Result<never> | null> {
  if (!input.lesson_id) return null;
  const { data } = await db.from("lessons").select("course_id").eq("id", input.lesson_id).maybeSingle();
  return data?.course_id === input.course_id ? null : fail("That lesson doesn't belong to the selected course.");
}

function row(r: ResourceInput) {
  const external = r.kind === "link" || r.kind === "video_ref";
  return {
    title: r.title, description: r.description, kind: r.kind,
    storage_path: external ? null : r.storage_path, external_url: external ? r.external_url : null,
    file_size: external ? null : r.file_size, mime_type: external ? null : r.mime_type,
    category_id: r.category_id, course_id: r.course_id, lesson_id: r.lesson_id,
    visibility: r.visibility, is_published: r.is_published,
  };
}

export async function createResource(db: Db, input: ResourceInput): Promise<Result<{ id: string }>> {
  const bad = await checkLesson(db, input);
  if (bad) return bad;
  const { data, error } = await db.from("resources").insert(row(input)).select("id").single();
  return error ? dbError(error, { reference: "The selected course, lesson or category no longer exists." }) : ok(data);
}

/** Returns the previous storage path when the file was replaced, so the caller can delete the old object. */
export async function updateResource(db: Db, id: string, input: ResourceInput): Promise<Result<{ replacedPath: string | null }>> {
  const { data: prev } = await db.from("resources").select("storage_path").eq("id", id).maybeSingle();
  if (!prev) return fail("Resource not found.");
  const bad = await checkLesson(db, input);
  if (bad) return bad;
  const next = row(input);
  const { error } = await db.from("resources").update(next).eq("id", id);
  if (error) return dbError(error, { reference: "The selected course, lesson or category no longer exists." });
  return ok({ replacedPath: prev.storage_path && prev.storage_path !== next.storage_path ? prev.storage_path : null });
}

export async function deleteResource(db: Db, id: string): Promise<Result<{ storagePath: string | null }>> {
  const { data: r } = await db.from("resources").select("storage_path").eq("id", id).maybeSingle();
  if (!r) return fail("Resource not found.");
  const { error } = await db.from("resources").delete().eq("id", id);
  return error ? dbError(error) : ok({ storagePath: r.storage_path });
}

export async function grantByEmail(db: Db, resourceId: string, email: string): Promise<Result> {
  const clean = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return fail("Enter a valid email address.");
  const { data: p } = await db.from("profiles").select("id").eq("email", clean).maybeSingle();
  if (!p) return fail("No student account uses that email.");
  const { error } = await db.from("resource_access_grants").upsert({ resource_id: resourceId, user_id: p.id }, { onConflict: "resource_id,user_id", ignoreDuplicates: true });
  return error ? dbError(error) : ok(undefined);
}

export async function revokeGrant(db: Db, resourceId: string, userId: string): Promise<Result> {
  const { error } = await db.from("resource_access_grants").delete().eq("resource_id", resourceId).eq("user_id", userId);
  return error ? dbError(error) : ok(undefined);
}
