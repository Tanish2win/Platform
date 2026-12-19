import { Lock, PlayCircle } from "lucide-react";
import { formatLessonDuration } from "@/lib/utils/format";
import type { Module } from "@/types/db";

export function Curriculum({ modules }: { modules: Module[] }) {
  if (!modules.length) return <p className="text-sm text-muted">The curriculum will be published soon.</p>;
  return (
    <div className="divide-y divide-line rounded-2xl border border-line">
      {modules.map((m, i) => {
        const lessons = m.lessons.filter((l) => l.is_published);
        return (
          <details key={m.id} open={i === 0} className="group p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium marker:hidden">
              <span>{m.title}</span>
              <span className="text-xs font-normal text-muted">{lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}</span>
            </summary>
            <ul className="mt-3 space-y-1">
              {lessons.map((l) => (
                <li key={l.id} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm">
                  {l.is_free_preview
                    ? <PlayCircle size={18} aria-hidden className="shrink-0 text-accent" />
                    : <Lock size={18} aria-hidden className="shrink-0 text-muted" />}
                  <span className="flex-1">{l.title}</span>
                  {l.is_free_preview
                    ? <span className="rounded-md bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">Free preview</span>
                    : <span className="sr-only">Locked until you enrol</span>}
                  <span className="w-14 text-right text-xs text-muted">{formatLessonDuration(l.duration_seconds)}</span>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
