import "server-only";
import { createClient } from "@/lib/supabase/server";
import { percent } from "@/lib/utils/resume";

/**
 * Student-facing reads. They run as the signed-in user (RLS applies), but every query is ALSO filtered by
 * user_id: admins have broad RLS access, and an admin's own dashboard must still show only their own data.
 */

export type CourseProgress = { total: number; completed: number; percent: number; lastLessonId: string | null; lastActivity: string | null };
export type MyCourse = {
  id: string; title: string; slug: string; thumbnail_path: string | null; short_description: string | null;
  enrolledAt: string; completedAt: string | null; progress: CourseProgress;
};

type ProgressRow = { course_id: string; total_lessons: number; completed_lessons: number; last_lesson_id: string | null; last_activity: string | null };

export async function getMyCourses(userId: string): Promise<MyCourse[]> {
  const sb = await createClient();
  const [enr, prog] = await Promise.all([
    sb.from("enrollments")
      .select("enrolled_at,completed_at,course:courses(id,title,slug,thumbnail_path,short_description)")
      .eq("user_id", userId).eq("status", "active").order("enrolled_at", { ascending: false }),
    sb.rpc("my_course_progress"),
  ]);
  if (enr.error) throw new Error("Could not load your courses");
  const rows = (prog.data ?? []) as ProgressRow[];
  const byCourse = new Map<string, ProgressRow>(rows.map((p) => [p.course_id, p]));
  return (enr.data ?? []).flatMap((e) => {
    const c = e.course as unknown as { id: string; title: string; slug: string; thumbnail_path: string | null; short_description: string | null } | null;
    if (!c) return [];
    const p = byCourse.get(c.id);
    return [{
      ...c, enrolledAt: e.enrolled_at, completedAt: e.completed_at,
      progress: { total: p?.total_lessons ?? 0, completed: p?.completed_lessons ?? 0, percent: percent(p?.completed_lessons ?? 0, p?.total_lessons ?? 0), lastLessonId: p?.last_lesson_id ?? null, lastActivity: p?.last_activity ?? null },
    }];
  });
}

export async function getRecentActivity(userId: string, limit = 6) {
  const sb = await createClient();
  const { data } = await sb.from("lesson_progress")
    .select("completed,updated_at,lesson:lessons(id,title,course:courses(title,slug))")
    .eq("user_id", userId).order("updated_at", { ascending: false }).limit(limit);
  return (data ?? []).flatMap((r) => {
    const l = r.lesson as unknown as { id: string; title: string; course: { title: string; slug: string } | null } | null;
    return l?.course ? [{ completed: r.completed, at: r.updated_at, lessonId: l.id, lesson: l.title, course: l.course.title, slug: l.course.slug }] : [];
  });
}

export async function getAnnouncements(limit = 5) {
  const sb = await createClient();
  const { data } = await sb.from("announcements").select("id,title,body,published_at,course:courses(title)")
    .eq("is_published", true).order("published_at", { ascending: false, nullsFirst: false }).limit(limit);
  return (data ?? []).map((a) => ({ ...a, course: (a.course as unknown as { title: string } | null)?.title ?? null }));
}

export async function getMyOrders(userId: string) {
  const sb = await createClient();
  const { data, error } = await sb.from("orders")
    .select("id,order_number,status,total_paise,created_at,paid_at,order_items(id,title)")
    .eq("user_id", userId).order("created_at", { ascending: false });
  if (error) throw new Error("Could not load your orders");
  return data ?? [];
}

export async function getMyOrder(userId: string, orderId: string) {
  const sb = await createClient();
  const { data } = await sb.from("orders")
    .select("id,order_number,status,currency,subtotal_paise,discount_paise,total_paise,created_at,paid_at,coupon:coupons(code),order_items(id,title,price_paise),payments(id,provider_payment_id,provider_order_id,status,method,amount_paise,refunded_paise)")
    .eq("user_id", userId).eq("id", orderId).maybeSingle();
  return data;
}

export type MyResource = {
  id: string; title: string; description: string | null; kind: string; file_size: number | null; visibility: string;
  course: { title: string; slug: string } | null; category: { name: string } | null;
};
/** Everything this student may open: public, member, course-purchaser and individually-granted files (RLS decides). */
export async function getMyResources(): Promise<MyResource[]> {
  const sb = await createClient();
  const { data, error } = await sb.from("resources")
    .select("id,title,description,kind,file_size,visibility,course:courses(title,slug),category:categories(name)")
    .eq("is_published", true).order("created_at", { ascending: false }).limit(300);
  if (error) throw new Error("Could not load resources");
  return (data ?? []) as unknown as MyResource[];
}

export type LearnLesson = { id: string; title: string; description: string | null; position: number; duration_seconds: number; is_free_preview: boolean; module_id: string };
export type LearnModule = { id: string; title: string; position: number; lessons: LearnLesson[] };

/** Course structure plus this student's progress. `denied` means the course exists but the user isn't enrolled. */
export async function getLearnData(userId: string, slug: string) {
  const sb = await createClient();
  const { data: course } = await sb.from("courses").select("id,title,slug,status,thumbnail_path").eq("slug", slug).maybeSingle();
  if (!course) return null;

  const [{ data: enrolment }, { data: isAdmin }] = await Promise.all([
    sb.from("enrollments").select("id").eq("user_id", userId).eq("course_id", course.id).eq("status", "active").maybeSingle(),
    sb.rpc("is_admin"),
  ]);
  if (!enrolment && !isAdmin) return { denied: true as const, course };

  const [{ data: mods }, { data: prog }, { data: me }] = await Promise.all([
    sb.from("modules").select("id,title,position,lessons(id,title,description,position,duration_seconds,is_free_preview,is_published,module_id)").eq("course_id", course.id).order("position"),
    sb.from("lesson_progress").select("lesson_id,completed,last_position_seconds,updated_at").eq("user_id", userId).eq("course_id", course.id),
    sb.rpc("my_course_progress"),
  ]);

  const modules: LearnModule[] = (mods ?? []).map((m) => ({
    id: m.id, title: m.title, position: m.position,
    lessons: (m.lessons as (LearnLesson & { is_published: boolean })[]).filter((l) => l.is_published).sort((a, b) => a.position - b.position),
  })).filter((m) => m.lessons.length > 0);
  const lessons = modules.flatMap((m) => m.lessons);
  const progress = new Map((prog ?? []).map((p) => [p.lesson_id, { completed: p.completed, position: p.last_position_seconds }]));
  const mine = (me ?? []).find((p: { course_id: string }) => p.course_id === course.id) as { last_lesson_id: string | null } | undefined;
  return { denied: false as const, course, modules, lessons, progress, lastLessonId: mine?.last_lesson_id ?? null, isAdmin: !!isAdmin };
}
