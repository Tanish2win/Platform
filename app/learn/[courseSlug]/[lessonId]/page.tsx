import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@/lib/admin/action-helpers";
import { getPlayback } from "@/lib/video/bunny";
import { getLearnData } from "@/services/student.service";
import { adjacentLessons } from "@/lib/utils/resume";
import { CurriculumSidebar } from "@/components/learning/curriculum-sidebar";
import { LessonPlayer } from "@/components/learning/lesson-player";
import { CompleteButton } from "@/components/learning/complete-button";
import { ResourceList } from "@/components/courses/resource-list";

export const metadata: Metadata = { title: "Lesson", robots: { index: false } };

export default async function LessonPage({ params }: PageProps<"/learn/[courseSlug]/[lessonId]">) {
  const { user } = await requireUser();
  const { courseSlug, lessonId } = await params;
  if (!isUuid(lessonId)) notFound();

  const data = await getLearnData(user.id, courseSlug);
  if (!data) notFound();
  if (data.denied) redirect(`/courses/${courseSlug}`);
  const lesson = data.lessons.find((l) => l.id === lessonId);
  if (!lesson) notFound();

  // Authorise in Postgres (the single source of truth) before any private pointer is read.
  const sb = await createClient();
  const { data: allowed } = await sb.rpc("can_access_lesson", { uid: user.id, lid: lessonId });
  if (!allowed) redirect(`/courses/${courseSlug}`);

  const { data: pointer } = await createAdminClient().from("lessons").select("video_provider,video_id").eq("id", lessonId).single();
  const playback = getPlayback(pointer ?? { video_provider: null, video_id: null });

  const { data: files } = await sb.from("resources")
    .select("id,title,description,kind,file_size,created_at,lesson_id,category:categories(name,slug)")
    .eq("course_id", data.course.id).eq("is_published", true).or(`lesson_id.is.null,lesson_id.eq.${lessonId}`).order("created_at");
  const resources = (files ?? []) as unknown as (Parameters<typeof ResourceList>[0]["resources"][number] & { lesson_id: string | null })[];

  const mine = data.progress.get(lessonId);
  const { prev, next } = adjacentLessons(data.lessons, lessonId);
  const nav = "inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface";

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 p-4 lg:grid-cols-[1fr_340px]">
      <article className="min-w-0 space-y-6">
        <div><Link href={`/learn/${courseSlug}`} className="text-sm text-muted hover:text-ink">{data.course.title}</Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{lesson.title}</h1></div>

        {playback.status === "ready" ? (
          <LessonPlayer src={playback.src} title={lesson.title} lessonId={lessonId} startAt={mine?.position ?? 0} completed={!!mine?.completed} />
        ) : (
          <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-dashed border-line bg-bg p-6 text-center text-sm text-muted">
            {playback.status === "none" ? "The video for this lesson is coming soon. You can still read the notes below and download any materials."
              : data.isAdmin ? `Admin note: ${playback.reason}` : "This video isn't available right now. Please try again later."}
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <CompleteButton lessonId={lessonId} completed={!!mine?.completed} />
          <div className="flex gap-2">
            {prev ? <Link href={`/learn/${courseSlug}/${prev.id}`} className={nav}>← Previous</Link> : <span className={`${nav} pointer-events-none opacity-40`} aria-disabled>← Previous</span>}
            {next ? <Link href={`/learn/${courseSlug}/${next.id}`} className={`${nav} border-primary bg-primary text-white hover:bg-primary-hover`}>Next lesson →</Link> : <span className={`${nav} pointer-events-none opacity-40`} aria-disabled>Next lesson →</span>}
          </div>
        </div>

        {lesson.description && <section className="space-y-2"><h2 className="text-lg font-semibold">About this lesson</h2><p className="whitespace-pre-line text-muted">{lesson.description}</p></section>}

        {resources.length > 0 && (
          <section className="space-y-3"><h2 className="text-lg font-semibold">Downloads</h2>
            <ResourceList resources={resources} /></section>
        )}
      </article>

      <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
        <CurriculumSidebar slug={courseSlug} modules={data.modules} progress={data.progress} currentId={lessonId} />
      </aside>
    </div>
  );
}
