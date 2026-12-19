"use server";

import { redirect } from "next/navigation";
import { adminContext } from "@/lib/auth/admin-context";
import { formToObject, isUuid, refreshAdmin, stateFrom, zodState } from "@/lib/admin/action-helpers";
import { invalidateCourse, invalidatePublic } from "@/lib/admin/invalidate";
import { courseSchema, lessonSchema, moduleSchema } from "@/lib/validations/admin";
import * as svc from "@/services/admin/courses";
import type { Result } from "@/services/admin/result";
import type { ActionState } from "@/lib/validations/auth";

const bad = (): ActionState => ({ error: "Invalid request." });

export async function saveCourseAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const parsed = courseSchema.safeParse(formToObject(fd, ["instructor_ids"]));
  if (!parsed.success) return zodState(parsed.error);
  const id = fd.get("id");

  if (!id) {
    const r = await svc.createCourse(db, parsed.data);
    if (!r.ok) return stateFrom(r, "");
    invalidateCourse(r.data.slug);
    redirect(`/admin/courses/${r.data.id}?created=1`);
  }
  if (!isUuid(id)) return bad();
  const r = await svc.updateCourse(db, id, parsed.data);
  if (r.ok) {
    invalidateCourse(r.data.slug);
    if (r.data.previousSlug !== r.data.slug) invalidateCourse(r.data.previousSlug);
    invalidatePublic("categories");
    refreshAdmin();
  }
  return stateFrom(r, "Course saved.");
}

export async function setCourseStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id"), status = fd.get("status");
  if (!isUuid(id) || (status !== "draft" && status !== "published" && status !== "archived")) return bad();
  const r = await svc.setCourseStatus(db, id, status);
  if (r.ok) { invalidateCourse(r.data.slug); refreshAdmin(); }
  return stateFrom(r, status === "published" ? "Course published." : status === "archived" ? "Course archived." : "Course moved to draft.");
}

export async function deleteCourseAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id");
  if (!isUuid(id)) return bad();
  const r = await svc.deleteCourse(db, id);
  if (!r.ok) return stateFrom(r, "");
  invalidateCourse(r.data.slug);
  redirect("/admin/courses");
}

/** Shared tail for curriculum mutations: expire the public course page and refresh the open admin page. */
function done(r: Result<{ slug: string | null }>, message: string): ActionState {
  if (r.ok) { invalidateCourse(r.data.slug); refreshAdmin(); }
  return stateFrom(r, message);
}

export async function addModuleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const courseId = fd.get("course_id");
  const p = moduleSchema.safeParse(formToObject(fd));
  if (!isUuid(courseId)) return bad();
  if (!p.success) return zodState(p.error);
  return done(await svc.addModule(db, courseId, p.data), "Module added.");
}
export async function renameModuleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id"), p = moduleSchema.safeParse(formToObject(fd));
  if (!isUuid(id)) return bad();
  if (!p.success) return zodState(p.error);
  return done(await svc.renameModule(db, id, p.data), "Module renamed.");
}
export async function deleteModuleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id");
  return isUuid(id) ? done(await svc.deleteModule(db, id), "Module deleted.") : bad();
}
export async function moveModuleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id"), dir = Number(fd.get("direction"));
  return isUuid(id) && (dir === -1 || dir === 1) ? done(await svc.moveModule(db, id, dir), "Moved.") : bad();
}

export async function addLessonAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const moduleId = fd.get("module_id"), p = lessonSchema.safeParse(formToObject(fd));
  if (!isUuid(moduleId)) return bad();
  if (!p.success) return zodState(p.error);
  return done(await svc.addLesson(db, moduleId, p.data), "Lesson added.");
}
export async function updateLessonAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id"), p = lessonSchema.safeParse(formToObject(fd));
  if (!isUuid(id)) return bad();
  if (!p.success) return zodState(p.error);
  return done(await svc.updateLesson(db, id, p.data), "Lesson saved.");
}
export async function deleteLessonAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id");
  return isUuid(id) ? done(await svc.deleteLesson(db, id), "Lesson deleted.") : bad();
}
export async function moveLessonAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id"), dir = Number(fd.get("direction"));
  return isUuid(id) && (dir === -1 || dir === 1) ? done(await svc.moveLesson(db, id, dir), "Moved.") : bad();
}
