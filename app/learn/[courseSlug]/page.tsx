import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getLearnData } from "@/services/student.service";
import { pickResumeLessonId } from "@/lib/utils/resume";

export const metadata: Metadata = { title: "Learn", robots: { index: false } };

/** /learn/[courseSlug] sends the student to where they left off. */
export default async function LearnIndex({ params }: PageProps<"/learn/[courseSlug]">) {
  const { user } = await requireUser();
  const { courseSlug } = await params;
  const data = await getLearnData(user.id, courseSlug);
  if (!data) notFound();
  if (data.denied) redirect(`/courses/${courseSlug}`);
  const id = pickResumeLessonId(data.lessons, data.progress, data.lastLessonId);
  if (id) redirect(`/learn/${courseSlug}/${id}`);
  return (
    <div className="mx-auto max-w-xl space-y-3 p-10 text-center">
      <h1 className="text-2xl font-semibold">{data.course.title}</h1>
      <p className="text-muted">The lessons for this course are being prepared. Check back soon.</p>
      <Link href="/dashboard/courses" className="text-sm text-primary hover:underline">Back to my courses</Link>
    </div>
  );
}
