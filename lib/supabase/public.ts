import { createClient } from "@supabase/supabase-js";

/**
 * Cookie-free anon client for PUBLIC catalogue data. Safe inside "use cache"
 * scopes because it never reads the request. RLS still applies (anon role).
 */
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Public URL for files in public buckets (thumbnails, banners, avatars). */
export function publicFileUrl(bucket: "course-media" | "avatars", path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}
