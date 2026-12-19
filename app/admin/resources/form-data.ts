import type { Db } from "@/services/admin/result";

/** Options needed by the resource form: courses, categories and every lesson (to filter by course in the browser). */
export async function loadResourceFormData(db: Db) {
  const [{ data: courses }, { data: categories }, { data: lessons }] = await Promise.all([
    db.from("courses").select("id,title").order("title"),
    db.from("categories").select("id,name").order("sort_order").order("name"),
    db.from("lessons").select("id,title,course_id,module:modules(title,position),position").order("position"),
  ]);
  return {
    courses: courses ?? [],
    categories: categories ?? [],
    lessons: (lessons ?? []).map((l) => ({
      id: l.id, title: l.title, course_id: l.course_id,
      module_title: (l.module as unknown as { title: string } | null)?.title ?? "",
    })),
  };
}
