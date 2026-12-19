import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getAnnouncements, getMyCourses, getRecentActivity } from "@/services/student.service";
import { MyCourseCard } from "@/components/dashboard/my-course-card";
import { ProgressBar } from "@/components/dashboard/progress-bar";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };
const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default async function DashboardPage() {
  const { user, profile } = await requireUser();
  const [courses, activity, announcements] = await Promise.all([getMyCourses(user.id), getRecentActivity(user.id), getAnnouncements(3)]);

  const completed = courses.filter((c) => c.completedAt || (c.progress.total > 0 && c.progress.completed >= c.progress.total));
  const inProgress = courses.filter((c) => !completed.includes(c) && (c.progress.completed > 0 || c.progress.lastActivity));
  const featured = [...courses].filter((c) => !completed.includes(c)).sort((a, b) => (b.progress.lastActivity ?? "").localeCompare(a.progress.lastActivity ?? ""))[0];
  const first = profile.full_name?.split(" ")[0];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <header><h1 className="text-2xl font-semibold tracking-tight">Welcome{first ? `, ${first}` : ""}</h1>
        <p className="text-sm text-muted">Pick up where you left off.</p></header>

      <div className="grid gap-4 sm:grid-cols-3">
        {[["Enrolled courses", courses.length], ["In progress", inProgress.length], ["Completed", completed.length]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-line bg-bg p-5"><p className="text-sm text-muted">{l}</p><p className="mt-1 text-3xl font-semibold">{v}</p></div>
        ))}
      </div>

      {courses.length === 0 ? (
        <EmptyState title="You haven't enrolled in a course yet" body="Browse the catalogue to find a course, or start with a free one." href="/courses" cta="Browse courses" />
      ) : (
        <>
          {featured && (
            <section className="flex flex-col gap-4 rounded-2xl border border-line bg-bg p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1 space-y-2"><p className="text-sm font-medium text-primary">Continue learning</p>
                <h2 className="truncate text-lg font-semibold">{featured.title}</h2>
                <ProgressBar value={featured.progress.percent} label={`${featured.title} progress`} />
                <p className="text-xs text-muted">{featured.progress.completed} of {featured.progress.total} lessons done</p></div>
              <Link href={`/learn/${featured.slug}`} className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-white hover:bg-primary-hover">Resume</Link>
            </section>
          )}
          <section className="space-y-3">
            <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">My courses</h2><Link href="/dashboard/courses" className="text-sm text-primary hover:underline">View all</Link></div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.slice(0, 3).map((c) => <li key={c.id} className="flex"><div className="flex w-full"><MyCourseCard course={c} /></div></li>)}</ul>
          </section>
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3"><h2 className="text-lg font-semibold">Recent activity</h2>
          {activity.length === 0 ? <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">Your lessons will show up here as you watch them.</p> : (
            <ul className="divide-y divide-line rounded-2xl border border-line bg-bg">
              {activity.map((a) => (
                <li key={`${a.lessonId}-${a.at}`} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <Link href={`/learn/${a.slug}/${a.lessonId}`} className="min-w-0 hover:underline"><span className="block truncate font-medium">{a.lesson}</span><span className="block truncate text-xs text-muted">{a.course}</span></Link>
                  <span className="shrink-0 text-xs text-muted">{a.completed ? "Completed" : "Watched"} · {when(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="space-y-3"><h2 className="text-lg font-semibold">Announcements</h2>
          {announcements.length === 0 ? <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">No announcements right now.</p> : (
            <ul className="space-y-3">{announcements.map((a) => (
              <li key={a.id} className="rounded-2xl border border-line bg-bg p-4"><p className="font-medium">{a.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-muted">{a.body}</p>
                <p className="mt-2 text-xs text-muted">{[a.course, a.published_at ? when(a.published_at) : null].filter(Boolean).join(" · ")}</p></li>
            ))}</ul>
          )}
        </section>
      </div>
    </div>
  );
}
