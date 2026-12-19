import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { TAGS } from "@/lib/cache-tags";
import { CATALOG_PAGE_SIZE } from "@/lib/config";
import { pageRange, priceBounds, type CatalogParams } from "@/lib/utils/catalog-params";
import type { CourseCard, CourseDetail } from "@/types/db";

const CARD_SELECT =
  "id,title,slug,short_description,thumbnail_path,price_paise,discount_price_paise,effective_price_paise," +
  "level,language,duration_minutes,enrollment_count,is_featured," +
  "category:categories(name,slug),course_instructors(sort_order,instructor:instructors(name))";

/**
 * The slice of the PostgREST builder this query uses. Typing it by hand avoids
 * TypeScript's very deep inference on dynamic select strings, and lets one filter
 * function serve both the page query and the out-of-range count query.
 */
interface QueryResult { data: unknown[] | null; error: { code?: string; message: string } | null; count: number | null }
interface CatalogQuery extends PromiseLike<QueryResult> {
  or(filters: string): CatalogQuery;
  eq(column: string, value: string): CatalogQuery;
  gte(column: string, value: number): CatalogQuery;
  lte(column: string, value: number): CatalogQuery;
  order(column: string, opts?: { ascending?: boolean; nullsFirst?: boolean }): CatalogQuery;
  range(from: number, to: number): PromiseLike<QueryResult>;
}

/** Throwing (not swallowing) keeps failed fetches out of the cache. */
function fail(scope: string, error: { message: string } | null): never {
  console.error(`[${scope}]`, error?.message);
  throw new Error(`Could not load ${scope}`);
}

export async function getCatalog(params: CatalogParams) {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.courses);

  const sb = createPublicClient();
  const cat = params.category ? "categories!inner" : "categories";
  const select = CARD_SELECT.replace("category:categories(", `category:${cat}(`);

  const filtered = (q: CatalogQuery): CatalogQuery => {
    let r = q;
    if (params.q) r = r.or(`title.ilike.%${params.q}%,short_description.ilike.%${params.q}%`);
    if (params.category) r = r.eq("category.slug", params.category);
    const { min, max } = priceBounds(params.price);
    if (min !== undefined) r = r.gte("effective_price_paise", min);
    if (max !== undefined) r = r.lte("effective_price_paise", max);
    return r;
  };

  let q = filtered(sb.from("courses").select(select, { count: "exact" }) as unknown as CatalogQuery);
  switch (params.sort) {
    case "newest": q = q.order("published_at", { ascending: false, nullsFirst: false }); break;
    case "price-asc": q = q.order("effective_price_paise", { ascending: true }); break;
    case "price-desc": q = q.order("effective_price_paise", { ascending: false }); break;
    default: q = q.order("enrollment_count", { ascending: false }).order("published_at", { ascending: false, nullsFirst: false });
  }
  const [from, to] = pageRange(params.page);
  const { data, error, count } = await q.range(from, to);

  let total = count ?? 0;
  if (error) {
    // PGRST103: the requested page is past the last row. Show an empty page with the real total.
    if (error.code !== "PGRST103") fail("courses", error);
    const head = await filtered(sb.from("courses").select("id", { count: "exact", head: true }) as unknown as CatalogQuery);
    total = head.count ?? 0;
  }
  return {
    courses: (error ? [] : data ?? []) as unknown as CourseCard[],
    total,
    totalPages: Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE)),
  };
}

async function list(kind: "featured" | "popular" | "recent", limit: number): Promise<CourseCard[]> {
  const sb = createPublicClient();
  let q = sb.from("courses").select(CARD_SELECT);
  if (kind === "featured") q = q.eq("is_featured", true).order("published_at", { ascending: false });
  else if (kind === "popular") q = q.order("enrollment_count", { ascending: false }).order("published_at", { ascending: false });
  else q = q.order("published_at", { ascending: false });
  const { data, error } = await q.limit(limit);
  if (error) fail("courses", error);
  return (data ?? []) as unknown as CourseCard[];
}

export async function getFeaturedCourses(limit = 4) {
  "use cache"; cacheLife("minutes"); cacheTag(TAGS.courses);
  return list("featured", limit);
}
export async function getPopularCourses(limit = 4) {
  "use cache"; cacheLife("minutes"); cacheTag(TAGS.courses);
  return list("popular", limit);
}
export async function getRecentCourses(limit = 4) {
  "use cache"; cacheLife("minutes"); cacheTag(TAGS.courses);
  return list("recent", limit);
}

export async function getCourseDetail(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.courses, `course:${slug}`);

  const sb = createPublicClient();
  const { data, error } = await sb
    .from("courses")
    .select(
      CARD_SELECT +
        ",description,learning_outcomes,prerequisites,published_at,updated_at," +
        "instructors:course_instructors(sort_order,instructor:instructors(name,headline,bio))," +
        "modules(id,title,position,lessons(id,title,description,position,duration_seconds,is_free_preview,is_published))",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) fail("course", error);
  if (!data) return null;

  const course = data as unknown as CourseDetail;
  course.modules = [...course.modules]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({ ...m, lessons: [...m.lessons].sort((a, b) => a.position - b.position) }));

  const [{ data: included }, { data: faqs }] = await Promise.all([
    sb.rpc("course_resource_titles", { cid: course.id }),
    sb.from("faqs").select("id,question,answer").eq("course_id", course.id).order("sort_order"),
  ]);
  return {
    course,
    includedResources: (included ?? []) as { title: string; kind: string }[],
    faqs: (faqs ?? []) as { id: string; question: string; answer: string }[],
  };
}

export async function getSitemapCourses() {
  "use cache"; cacheLife("hours"); cacheTag(TAGS.courses);
  const { data, error } = await createPublicClient()
    .from("courses").select("slug,updated_at").order("updated_at", { ascending: false }).limit(5000);
  if (error) fail("sitemap", error);
  return data ?? [];
}
