import { CourseCard } from "./course-card";
import type { CourseCard as Course } from "@/types/db";

export function CourseGrid({ courses, priorityCount = 0 }: { courses: Course[]; priorityCount?: number }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {courses.map((c, i) => <li key={c.id} className="flex"><div className="flex w-full"><CourseCard course={c} priority={i < priorityCount} /></div></li>)}
    </ul>
  );
}
