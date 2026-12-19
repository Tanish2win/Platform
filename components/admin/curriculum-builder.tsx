import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextArea, TextField } from "./form";
import { Badge } from "./ui";
import {
  addLessonAction, addModuleAction, deleteLessonAction, deleteModuleAction,
  moveLessonAction, moveModuleAction, renameModuleAction, updateLessonAction,
} from "@/app/admin/courses/actions";

export type BuilderLesson = {
  id: string; title: string; description: string | null; position: number; video_provider: string | null; video_id: string | null;
  duration_seconds: number; is_free_preview: boolean; is_published: boolean;
};
export type BuilderModule = { id: string; title: string; position: number; lessons: BuilderLesson[] };

const PROVIDERS = [{ value: "bunny", label: "Bunny Stream" }, { value: "mux", label: "Mux" }];

function MoveButtons({ id, action, label }: { id: string; action: typeof moveModuleAction; label: string }) {
  return (
    <div className="flex">
      {[-1, 1].map((d) => (
        <ActionForm key={d} action={action} hideMessage>
          <input type="hidden" name="id" value={id} /><input type="hidden" name="direction" value={d} />
          <button type="submit" aria-label={`Move ${label} ${d < 0 ? "up" : "down"}`} className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-ink">
            {d < 0 ? <ArrowUp size={16} aria-hidden /> : <ArrowDown size={16} aria-hidden />}
          </button>
        </ActionForm>
      ))}
    </div>
  );
}

function DeleteButton({ id, action, confirm, label }: { id: string; action: typeof deleteModuleAction; confirm: string; label: string }) {
  return (
    <ActionForm action={action} confirm={confirm}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" aria-label={label} className="rounded-md p-1.5 text-danger hover:bg-danger/10"><Trash2 size={16} aria-hidden /></button>
    </ActionForm>
  );
}

function LessonFields({ lesson }: { lesson?: BuilderLesson }) {
  return (
    <div className="space-y-3">
      <TextField name="title" label="Lesson title" required defaultValue={lesson?.title} maxLength={140} />
      <TextArea name="description" label="Description" rows={3} defaultValue={lesson?.description} />
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField name="video_provider" label="Video provider" defaultValue={lesson?.video_provider} emptyLabel="No video yet" options={PROVIDERS} />
        <TextField name="video_id" label="Video ID" defaultValue={lesson?.video_id} hint="The video GUID from your provider." />
        <TextField name="duration_minutes" label="Length (minutes)" type="number" step="0.5" min={0} defaultValue={lesson ? Math.round((lesson.duration_seconds / 60) * 10) / 10 : 0} />
      </div>
      <div className="flex flex-wrap gap-6">
        <CheckboxField name="is_free_preview" label="Free preview" defaultChecked={lesson?.is_free_preview} />
        <CheckboxField name="is_published" label="Published" defaultChecked={lesson ? lesson.is_published : true} />
      </div>
    </div>
  );
}

export function CurriculumBuilder({ courseId, modules }: { courseId: string; modules: BuilderModule[] }) {
  return (
    <div className="space-y-4">
      {modules.length === 0 && <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">No modules yet. Add the first one below.</p>}
      {modules.map((m, mi) => (
        <div key={m.id} className="rounded-2xl border border-line bg-bg">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
            <span className="text-xs font-medium text-muted">Module {mi + 1}</span>
            <ActionForm action={renameModuleAction} className="flex flex-1 items-center gap-2" hideMessage>
              <input type="hidden" name="id" value={m.id} />
              <input name="title" defaultValue={m.title} aria-label={`Module ${mi + 1} title`} required maxLength={140} className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 text-sm font-medium" />
              <SubmitButton variant="outline" pending="…">Rename</SubmitButton>
            </ActionForm>
            <MoveButtons id={m.id} action={moveModuleAction} label={`module ${m.title}`} />
            <DeleteButton id={m.id} action={deleteModuleAction} label={`Delete module ${m.title}`} confirm={`Delete "${m.title}" and its ${m.lessons.length} lesson(s)? This can't be undone.`} />
          </div>

          <ul className="divide-y divide-line">
            {m.lessons.map((l, li) => (
              <li key={l.id} className="p-3">
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 marker:hidden">
                    <span className="w-6 text-xs text-muted">{li + 1}.</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.title}</span>
                    {l.is_free_preview && <Badge tone="green">Preview</Badge>}
                    {!l.is_published && <Badge tone="amber">Hidden</Badge>}
                    {l.video_id ? <Badge tone="blue">Video</Badge> : <Badge>No video</Badge>}
                    <span className="text-xs text-muted">{Math.round(l.duration_seconds / 60)} min</span>
                  </summary>
                  <div className="mt-3 space-y-3 rounded-xl bg-surface p-3">
                    <ActionForm action={updateLessonAction} className="space-y-3">
                      <input type="hidden" name="id" value={l.id} />
                      <LessonFields lesson={l} />
                      <SubmitButton>Save lesson</SubmitButton>
                    </ActionForm>
                    <div className="flex items-center gap-2 border-t border-line pt-3">
                      <MoveButtons id={l.id} action={moveLessonAction} label={`lesson ${l.title}`} />
                      <DeleteButton id={l.id} action={deleteLessonAction} label={`Delete lesson ${l.title}`} confirm={`Delete lesson "${l.title}"? Students' progress on it will be lost.`} />
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>

          <details className="border-t border-line p-3">
            <summary className="cursor-pointer text-sm font-medium text-primary">Add a lesson to this module</summary>
            <ActionForm action={addLessonAction} className="mt-3 space-y-3">
              <input type="hidden" name="module_id" value={m.id} />
              <LessonFields />
              <SubmitButton>Add lesson</SubmitButton>
            </ActionForm>
          </details>
        </div>
      ))}

      <ActionForm action={addModuleAction} className="flex flex-wrap items-end gap-3 rounded-2xl border border-dashed border-line p-4">
        <input type="hidden" name="course_id" value={courseId} />
        <div className="min-w-60 flex-1"><TextField name="title" label="New module title" required maxLength={140} placeholder="e.g. Getting started" /></div>
        <SubmitButton>Add module</SubmitButton>
      </ActionForm>
    </div>
  );
}
