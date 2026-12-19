"use client";

import { ActionForm, SubmitButton } from "@/components/admin/form";
import { setLessonCompleteAction } from "@/app/learn/actions";

export function CompleteButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  return (
    <ActionForm action={setLessonCompleteAction} className="space-y-2">
      <input type="hidden" name="lessonId" value={lessonId} />
      <input type="hidden" name="completed" value={String(!completed)} />
      <SubmitButton variant={completed ? "outline" : "primary"} pending="Saving…">{completed ? "Completed ✓ Mark as not done" : "Mark as completed"}</SubmitButton>
    </ActionForm>
  );
}
