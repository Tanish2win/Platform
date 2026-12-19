import type { z } from "zod";
import { courseSchema, lessonSchema, moduleSchema } from "@/lib/validations/admin";
import { dbError, fail, ok, type Db, type Result } from "./result";

type CourseInput = z.infer<typeof courseSchema>;
type LessonInput = z.infer<typeof lessonSchema>;

const COURSE_UNIQUE = "Another course already uses that URL slug.";

function courseRow(c: CourseInput) {
  const { instructor_ids: _ignored, ...row } = c;
  void _ignored;
  return row;
}

async function setInstructors(db: Db, courseId: string, ids: string[]) {
  const del = await db.from("course_instructors").delete().eq("course_id", courseId);
  if (del.error) return del.error;
  if (!ids.length) return null;
  const ins = await db.from("course_instructors").insert(ids.map((instructor_id, i) => ({ course_id: courseId, instructor_id, sort_order: i })));
  return ins.error;
}

export async function createCourse(db: Db, input: CourseInput): Promise<Result<{ id: string; slug: string }>> {
  const { data, error } = await db.from("courses").insert(courseRow(input)).select("id, slug").single();
  if (error) return dbError(error, { unique: COURSE_UNIQUE });
  const e = await setInstructors(db, data.id, input.instructor_ids);
  if (e) return dbError(e);
  return ok(data);
}

export async function updateCourse(db: Db, id: string, input: CourseInput): Promise<Result<{ slug: string; previousSlug: string }>> {
  const { data: prev } = await db.from("courses").select("slug, status").eq("id", id).maybeSingle();
  if (!prev) return fail("Course not found.");
  if (input.status === "published" && prev.status !== "published") {
    const gate = await canPublish(db, id);
    if (!gate.ok) return gate;
  }
  const { error } = await db.from("courses").update(courseRow(input)).eq("id", id);
  if (error) return dbError(error, { unique: COURSE_UNIQUE });
  const e = await setInstructors(db, id, input.instructor_ids);
  if (e) return dbError(e);
  return ok({ slug: input.slug, previousSlug: prev.slug });
}

/** A course must contain at least one published lesson before students can see it. */
export async function canPublish(db: Db, courseId: string): Promise<Result> {
  const { count } = await db.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", courseId).eq("is_published", true);
  return (count ?? 0) > 0 ? ok(undefined) : fail("Add at least one published lesson before publishing this course.");
}

export async function setCourseStatus(db: Db, id: string, status: "draft" | "published" | "archived"): Promise<Result<{ slug: string }>> {
  const { data: c } = await db.from("courses").select("slug").eq("id", id).maybeSingle();
  if (!c) return fail("Course not found.");
  if (status === "published") {
    const gate = await canPublish(db, id);
    if (!gate.ok) return gate;
  }
  const { error } = await db.from("courses").update({ status }).eq("id", id);
  return error ? dbError(error) : ok({ slug: c.slug });
}

export async function deleteCourse(db: Db, id: string): Promise<Result<{ slug: string }>> {
  const { data: c } = await db.from("courses").select("slug").eq("id", id).maybeSingle();
  if (!c) return fail("Course not found.");
  const [orders, enrols] = await Promise.all([
    db.from("order_items").select("id", { count: "exact", head: true }).eq("course_id", id),
    db.from("enrollments").select("id", { count: "exact", head: true }).eq("course_id", id),
  ]);
  if ((orders.count ?? 0) > 0 || (enrols.count ?? 0) > 0)
    return fail("This course has orders or enrolled students, so it can't be deleted. Archive it instead.");
  const { error } = await db.from("courses").delete().eq("id", id);
  return error ? dbError(error, { reference: "This course is still used by a bundle or order." }) : ok({ slug: c.slug });
}

/** Keep the course's displayed duration in step with its lessons (when they have durations). */
async function refreshDuration(db: Db, courseId: string) {
  const { data } = await db.from("lessons").select("duration_seconds").eq("course_id", courseId).eq("is_published", true);
  const seconds = (data ?? []).reduce((n, l) => n + l.duration_seconds, 0);
  if (seconds > 0) await db.from("courses").update({ duration_minutes: Math.ceil(seconds / 60) }).eq("id", courseId);
}

async function courseSlugOf(db: Db, courseId: string) {
  const { data } = await db.from("courses").select("slug").eq("id", courseId).maybeSingle();
  return data?.slug ?? null;
}

// ---------- modules ----------
export async function addModule(db: Db, courseId: string, input: z.infer<typeof moduleSchema>): Promise<Result<{ slug: string | null }>> {
  const { data: last } = await db.from("modules").select("position").eq("course_id", courseId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("modules").insert({ course_id: courseId, title: input.title, position: (last?.position ?? 0) + 1 });
  return error ? dbError(error, { reference: "That course no longer exists." }) : ok({ slug: await courseSlugOf(db, courseId) });
}

async function moduleCourse(db: Db, moduleId: string) {
  const { data } = await db.from("modules").select("course_id").eq("id", moduleId).maybeSingle();
  return data?.course_id ?? null;
}

export async function renameModule(db: Db, id: string, input: z.infer<typeof moduleSchema>): Promise<Result<{ slug: string | null }>> {
  const courseId = await moduleCourse(db, id);
  if (!courseId) return fail("Module not found.");
  const { error } = await db.from("modules").update({ title: input.title }).eq("id", id);
  return error ? dbError(error) : ok({ slug: await courseSlugOf(db, courseId) });
}

export async function deleteModule(db: Db, id: string): Promise<Result<{ slug: string | null }>> {
  const courseId = await moduleCourse(db, id);
  if (!courseId) return fail("Module not found.");
  const { error } = await db.from("modules").delete().eq("id", id);
  if (error) return dbError(error);
  await refreshDuration(db, courseId);
  return ok({ slug: await courseSlugOf(db, courseId) });
}

export async function moveModule(db: Db, id: string, direction: -1 | 1): Promise<Result<{ slug: string | null }>> {
  const courseId = await moduleCourse(db, id);
  if (!courseId) return fail("Module not found.");
  const { error } = await db.rpc("move_module", { p_id: id, p_direction: direction });
  return error ? dbError(error) : ok({ slug: await courseSlugOf(db, courseId) });
}

// ---------- lessons ----------
const lessonRow = (l: LessonInput) => ({
  title: l.title, description: l.description, video_provider: l.video_provider, video_id: l.video_id,
  duration_seconds: Math.round(l.duration_minutes * 60), is_free_preview: l.is_free_preview, is_published: l.is_published,
});

export async function addLesson(db: Db, moduleId: string, input: LessonInput): Promise<Result<{ slug: string | null }>> {
  const courseId = await moduleCourse(db, moduleId);
  if (!courseId) return fail("Module not found.");
  const { data: last } = await db.from("lessons").select("position").eq("module_id", moduleId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("lessons").insert({ module_id: moduleId, position: (last?.position ?? 0) + 1, ...lessonRow(input) });
  if (error) return dbError(error);
  await refreshDuration(db, courseId);
  return ok({ slug: await courseSlugOf(db, courseId) });
}

async function lessonCourse(db: Db, lessonId: string) {
  const { data } = await db.from("lessons").select("course_id").eq("id", lessonId).maybeSingle();
  return data?.course_id ?? null;
}

export async function updateLesson(db: Db, id: string, input: LessonInput): Promise<Result<{ slug: string | null }>> {
  const courseId = await lessonCourse(db, id);
  if (!courseId) return fail("Lesson not found.");
  const { error } = await db.from("lessons").update(lessonRow(input)).eq("id", id);
  if (error) return dbError(error);
  await refreshDuration(db, courseId);
  return ok({ slug: await courseSlugOf(db, courseId) });
}

export async function deleteLesson(db: Db, id: string): Promise<Result<{ slug: string | null }>> {
  const courseId = await lessonCourse(db, id);
  if (!courseId) return fail("Lesson not found.");
  const { error } = await db.from("lessons").delete().eq("id", id);
  if (error) return dbError(error);
  await refreshDuration(db, courseId);
  return ok({ slug: await courseSlugOf(db, courseId) });
}

export async function moveLesson(db: Db, id: string, direction: -1 | 1): Promise<Result<{ slug: string | null }>> {
  const courseId = await lessonCourse(db, id);
  if (!courseId) return fail("Lesson not found.");
  const { error } = await db.rpc("move_lesson", { p_id: id, p_direction: direction });
  return error ? dbError(error) : ok({ slug: await courseSlugOf(db, courseId) });
}
