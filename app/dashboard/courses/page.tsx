import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getMyCourses } from "@/services/student.service";
import { MyCourseCard } from "@/components/dashboard/my-course-card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "My courses", robots: { index: false } };

export default async function MyCoursesPage() {
  const { user } = await requireUser();
  const courses = await getMyCourses(user.id);
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">My courses</h1>
      {courses.length === 0
        ? <EmptyState title="No courses yet" body="Courses you buy or enrol in will appear here." href="/courses" cta="Browse courses" />
        : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <li key={c.id} className="flex"><div className="flex w-full"><MyCourseCard course={c} /></div></li>)}</ul>}
    </div>
  );
}
