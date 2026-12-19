import Image from "next/image";
import { publicFileUrl } from "@/lib/supabase/public";

export function CourseThumbnail({ path, title, priority = false, sizes }: { path: string | null; title: string; priority?: boolean; sizes: string }) {
  const url = publicFileUrl("course-media", path);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-surface">
      {url ? (
        <Image src={url} alt={`Thumbnail for ${title}`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div aria-hidden className="flex h-full w-full items-center justify-center bg-primary/10 text-3xl font-semibold text-primary">
          {title.trim().charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  );
}
