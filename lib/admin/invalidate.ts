import "server-only";
import { updateTag } from "next/cache";
import { TAGS } from "@/lib/cache-tags";

/** Expire cached public pages immediately after an admin edit (Server Actions only). */
export function invalidatePublic(...keys: (keyof typeof TAGS)[]) {
  for (const k of keys) updateTag(TAGS[k]);
}
export function invalidateCourse(slug: string | null | undefined) {
  updateTag(TAGS.courses);
  if (slug) updateTag(`course:${slug}`);
}
