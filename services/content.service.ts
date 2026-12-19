import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { TAGS } from "@/lib/cache-tags";
import type { Category, Faq, PublicResource, Testimonial } from "@/types/db";

export async function getCategories() {
  "use cache"; cacheLife("hours"); cacheTag(TAGS.categories);
  const { data, error } = await createPublicClient()
    .from("categories").select("id,name,slug,description").order("sort_order").order("name");
  if (error) throw new Error("Could not load categories");
  return (data ?? []) as Category[];
}

export async function getSiteFaqs() {
  "use cache"; cacheLife("hours"); cacheTag(TAGS.site);
  const { data, error } = await createPublicClient()
    .from("faqs").select("id,question,answer").is("course_id", null).order("sort_order");
  if (error) throw new Error("Could not load FAQs");
  return (data ?? []) as Faq[];
}

export async function getTestimonials() {
  "use cache"; cacheLife("hours"); cacheTag(TAGS.site);
  const { data, error } = await createPublicClient()
    .from("testimonials").select("id,author_name,author_title,quote").order("sort_order").limit(6);
  if (error) throw new Error("Could not load testimonials");
  return (data ?? []) as Testimonial[];
}

const RES_SELECT = "id,title,description,kind,file_size,created_at,category:categories(name,slug)";

/** Free resources: RLS only ever returns published, public-visibility rows to anon. */
export async function getFreeResources(opts: { category?: string; limit?: number } = {}) {
  "use cache"; cacheLife("minutes"); cacheTag(TAGS.resources);
  const sb = createPublicClient();
  const cat = opts.category ? "categories!inner" : "categories";
  let q = sb.from("resources")
    .select(RES_SELECT.replace("category:categories(", `category:${cat}(`))
    .eq("visibility", "public").is("course_id", null)
    .order("created_at", { ascending: false });
  if (opts.category) q = q.eq("category.slug", opts.category);
  const { data, error } = await q.limit(opts.limit ?? 60);
  if (error) throw new Error("Could not load resources");
  return (data ?? []) as unknown as PublicResource[];
}
