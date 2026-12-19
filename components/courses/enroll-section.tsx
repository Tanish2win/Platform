import Link from "next/link";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { EnrollPanel } from "./enroll-panel";
import { FreeEnrollForm } from "./free-enroll-form";
import { Skeleton } from "@/components/ui/skeleton";

const btn = "flex h-12 w-full items-center justify-center rounded-lg text-base font-medium";

export function EnrollSkeleton() { return <Skeleton className="h-12 w-full" />; }

/** Per-visitor call to action. Reads the session, so the course page renders this inside <Suspense>. */
export async function EnrollSection({ courseId, slug, free }: { courseId: string; slug: string; free: boolean }) {
  const user = await getUser();
  if (user) {
    const { data } = await (await createClient()).from("enrollments").select("id")
      .eq("user_id", user.id).eq("course_id", courseId).eq("status", "active").maybeSingle();
    if (data) return <Link href={`/learn/${slug}`} className={`${btn} bg-primary text-white hover:bg-primary-hover`}>Go to course</Link>;
    return free ? <FreeEnrollForm slug={slug} /> : <EnrollPanel slug={slug} free={false} />;
  }
  if (free) {
    return (
      <div className="space-y-2">
        <Link href={`/login?next=${encodeURIComponent(`/courses/${slug}`)}`} className={`${btn} bg-primary text-white hover:bg-primary-hover`}>Log in to enrol for free</Link>
        <p className="text-center text-sm text-muted">New here? <Link href="/register" className="text-primary hover:underline">Create an account</Link></p>
      </div>
    );
  }
  return <EnrollPanel slug={slug} free={false} />;
}
