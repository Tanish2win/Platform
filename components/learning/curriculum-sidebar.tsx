import Link from "next/link";
import { CheckCircle2, Circle, PlayCircle } from "lucide-react";
import { ProgressBar } from "@/components/dashboard/progress-bar";
import { cn } from "@/lib/utils/cn";
import { formatLessonDuration } from "@/lib/utils/format";
import { percent, type ProgressMap } from "@/lib/utils/resume";
import type { LearnModule } from "@/services/student.service";

export function CurriculumSidebar({ slug, modules, progress, currentId }: { slug: string; modules: LearnModule[]; progress: ProgressMap; currentId: string }) {
  const lessons = modules.flatMap((m) => m.lessons);
  const done = lessons.filter((l) => progress.get(l.id)?.completed).length;
  const pct = percent(done, lessons.length);
  return (
    <nav aria-label="Course curriculum" className="space-y-4">
      <div className="space-y-2 rounded-xl bg-surface p-3">
        <p className="text-sm font-medium">{pct}% complete</p>
        <ProgressBar value={pct} label="Course progress" />
        <p className="text-xs text-muted">{done} of {lessons.length} lessons</p>
      </div>
      {modules.map((m) => (
        <details key={m.id} open={m.lessons.some((l) => l.id === currentId) || undefined} className="group">
          <summary className="cursor-pointer list-none px-1 py-1 text-sm font-semibold marker:hidden">{m.title}</summary>
          <ul className="mt-1 space-y-0.5">
            {m.lessons.map((l) => {
              const isDone = progress.get(l.id)?.completed, current = l.id === currentId;
              return (
                <li key={l.id}>
                  <Link href={`/learn/${slug}/${l.id}`} aria-current={current ? "page" : undefined}
                    className={cn("flex items-start gap-2 rounded-lg px-2 py-2 text-sm", current ? "bg-primary/10 font-medium text-primary" : "hover:bg-surface")}>
                    {isDone ? <CheckCircle2 size={18} aria-hidden className="mt-0.5 shrink-0 text-success" />
                      : current ? <PlayCircle size={18} aria-hidden className="mt-0.5 shrink-0" /> : <Circle size={18} aria-hidden className="mt-0.5 shrink-0 text-muted" />}
                    <span className="flex-1">{l.title}{isDone && <span className="sr-only"> (completed)</span>}</span>
                    <span className="shrink-0 text-xs text-muted">{formatLessonDuration(l.duration_seconds)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </nav>
  );
}
