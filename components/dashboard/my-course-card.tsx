import Link from "next/link";
import { CourseThumbnail } from "@/components/courses/thumbnail";
import { ProgressBar } from "./progress-bar";
import type { MyCourse } from "@/services/student.service";

export function MyCourseCard({ course }: { course: MyCourse }) {
  const { progress: p } = course;
  const done = !!course.completedAt || (p.total > 0 && p.completed >= p.total);
  const started = p.completed > 0 || p.lastActivity;
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line bg-bg p-3 shadow-sm">
      <CourseThumbnail path={course.thumbnail_path} title={course.title} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
      <div className="space-y-2 px-1">
        <h3 className="line-clamp-2 font-semibold leading-snug">{course.title}</h3>
        <ProgressBar value={p.percent} label={`${course.title} progress`} />
        <p className="flex items-center justify-between text-xs text-muted">
          <span>{p.completed} of {p.total} lessons</span>
          <span className={done ? "font-medium text-success" : ""}>{done ? "Completed" : `${p.percent}%`}</span>
        </p>
      </div>
      <Link href={`/learn/${course.slug}`} className="mt-auto inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover">
        {done ? "Review course" : started ? "Continue learning" : "Start learning"}
      </Link>
    </article>
  );
}
