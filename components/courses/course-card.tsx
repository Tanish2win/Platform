import Link from "next/link";
import { Clock } from "lucide-react";
import { CourseThumbnail } from "./thumbnail";
import { Price } from "./price";
import { formatDuration, levelLabel } from "@/lib/utils/format";
import type { CourseCard as Course } from "@/types/db";

export function CourseCard({ course, priority = false }: { course: Course; priority?: boolean }) {
  const instructor = [...course.course_instructors].sort((a, b) => a.sort_order - b.sort_order)[0]?.instructor?.name;
  const free = course.effective_price_paise === 0;
  return (
    <article className="group flex flex-col gap-3 rounded-2xl border border-line bg-bg p-3 shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/courses/${course.slug}`} className="space-y-3 outline-offset-4">
        <div className="relative">
          <CourseThumbnail path={course.thumbnail_path} title={course.title} priority={priority}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
          <span className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-xs font-medium ${free ? "bg-accent text-white" : "bg-navy text-bg"}`}>
            {free ? "Free" : "Premium"}
          </span>
        </div>
        <div className="space-y-1.5 px-1">
          {course.category && <p className="text-xs font-medium text-primary">{course.category.name}</p>}
          <h3 className="line-clamp-2 text-base font-semibold leading-snug group-hover:text-primary">{course.title}</h3>
          {course.short_description && <p className="line-clamp-2 text-sm text-muted">{course.short_description}</p>}
          {instructor && <p className="text-xs text-muted">By {instructor}</p>}
        </div>
      </Link>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line px-1 pt-3">
        <Price regular={course.price_paise} effective={course.effective_price_paise} />
        <span className="flex items-center gap-1 text-xs text-muted">
          {course.duration_minutes > 0 && <><Clock size={14} aria-hidden />{formatDuration(course.duration_minutes)} · </>}
          {levelLabel[course.level]}
        </span>
      </div>
    </article>
  );
}
