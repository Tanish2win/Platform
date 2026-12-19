export type OrderedLesson = { id: string };
export type ProgressMap = Map<string, { completed: boolean; position: number }>;

/**
 * Where "Continue learning" should go: the lesson last touched if it isn't finished,
 * otherwise the first unfinished lesson in course order; if everything is done, the last one touched (or first).
 */
export function pickResumeLessonId(lessons: OrderedLesson[], progress: ProgressMap, lastLessonId: string | null): string | null {
  if (!lessons.length) return null;
  const inCourse = (id: string | null) => (id && lessons.some((l) => l.id === id) ? id : null);
  const last = inCourse(lastLessonId);
  if (last && !progress.get(last)?.completed) return last;
  const firstOpen = lessons.find((l) => !progress.get(l.id)?.completed);
  if (firstOpen) return firstOpen.id;
  return last ?? lessons[0].id;
}

export function adjacentLessons<T extends { id: string }>(lessons: T[], currentId: string): { prev: T | null; next: T | null } {
  const i = lessons.findIndex((l) => l.id === currentId);
  if (i === -1) return { prev: null, next: null };
  return { prev: lessons[i - 1] ?? null, next: lessons[i + 1] ?? null };
}

export const percent = (done: number, total: number) => (total <= 0 ? 0 : Math.min(100, Math.round((done / total) * 100)));
