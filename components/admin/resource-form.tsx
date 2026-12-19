"use client";

import { useState } from "react";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextArea, TextField } from "./form";
import { FileUploader } from "./file-uploader";
import { saveResourceAction } from "@/app/admin/resources/actions";

export type ResourceFormValues = {
  id?: string; title?: string; description?: string | null; kind?: string; storage_path?: string | null; external_url?: string | null;
  category_id?: string | null; course_id?: string | null; lesson_id?: string | null; visibility?: string; is_published?: boolean;
};
type Lesson = { id: string; title: string; course_id: string; module_title: string };

const KINDS = [
  { value: "pdf", label: "PDF" }, { value: "doc", label: "Word document" }, { value: "ppt", label: "Presentation" },
  { value: "excel", label: "Spreadsheet" }, { value: "zip", label: "ZIP archive" }, { value: "image", label: "Image" },
  { value: "link", label: "External link" }, { value: "video_ref", label: "Video link" },
];
const VISIBILITY = [
  { value: "public", label: "Public: anyone, no login" }, { value: "registered", label: "Registered users: any signed-in student" },
  { value: "purchasers", label: "Course students: people enrolled in the course" }, { value: "specific", label: "Specific students: only people you grant" },
];
const ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.zip,.png,.jpg,.jpeg,.webp,.gif";

export function ResourceForm({ resource, courses, lessons, categories }: {
  resource?: ResourceFormValues; courses: { id: string; title: string }[]; lessons: Lesson[]; categories: { id: string; name: string }[];
}) {
  const [kind, setKind] = useState(resource?.kind ?? "pdf");
  const [courseId, setCourseId] = useState(resource?.course_id ?? "");
  const external = kind === "link" || kind === "video_ref";
  const courseLessons = lessons.filter((l) => l.course_id === courseId);

  return (
    <ActionForm action={saveResourceAction} className="space-y-5">
      {resource?.id && <input type="hidden" name="id" value={resource.id} />}
      <TextField name="title" label="Title" required defaultValue={resource?.title} maxLength={160} />
      <TextArea name="description" label="Description" rows={3} defaultValue={resource?.description} />
      <SelectField name="kind" label="Type" value={kind} onChange={setKind} options={KINDS} />
      {external ? (
        <TextField name="external_url" label="Link" type="url" required defaultValue={resource?.external_url} placeholder="https://" />
      ) : (
        <FileUploader kind="resource" accept={ACCEPT} label="File (up to 50 MB)" pathName="storage_path" sizeName="file_size" mimeName="mime_type" initialPath={resource?.storage_path} onKind={setKind} />
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <SelectField name="category_id" label="Category" defaultValue={resource?.category_id} emptyLabel="No category" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <SelectField name="course_id" label="Course" value={courseId} onChange={setCourseId} emptyLabel="Not tied to a course" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
        <SelectField key={courseId} name="lesson_id" label="Lesson" defaultValue={resource?.lesson_id && courseLessons.some((l) => l.id === resource.lesson_id) ? resource.lesson_id : ""}
          emptyLabel={courseId ? "Whole course" : "Choose a course first"} options={courseLessons.map((l) => ({ value: l.id, label: `${l.module_title} › ${l.title}` }))} />
      </div>
      <SelectField name="visibility" label="Who can access it" defaultValue={resource?.visibility ?? "purchasers"} options={VISIBILITY} />
      <CheckboxField name="is_published" label="Published" defaultChecked={resource?.is_published} hint="Unpublished resources are visible only to admins." />
      <SubmitButton>{resource?.id ? "Save changes" : "Create resource"}</SubmitButton>
    </ActionForm>
  );
}
