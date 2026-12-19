"use client";

import { ActionForm, CheckboxField, CheckboxGroup, SelectField, SubmitButton, TextArea, TextField } from "./form";
import { FileUploader } from "./file-uploader";
import { saveCourseAction } from "@/app/admin/courses/actions";
import { paiseToRupeesInput } from "@/lib/utils/admin-forms";
import { publicFileUrl } from "@/lib/supabase/public";

export type CourseFormValues = {
  id?: string; title?: string; slug?: string; short_description?: string | null; description?: string | null;
  thumbnail_path?: string | null; category_id?: string | null; level?: string; language?: string; duration_minutes?: number;
  price_paise?: number; discount_price_paise?: number | null; learning_outcomes?: string[]; prerequisites?: string[];
  status?: string; is_featured?: boolean; instructor_ids?: string[];
};

const LEVELS = [{ value: "all_levels", label: "All levels" }, { value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }, { value: "advanced", label: "Advanced" }];
const STATUSES = [{ value: "draft", label: "Draft (hidden)" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived (hidden)" }];

export function CourseForm({ course, categories, instructors }: {
  course?: CourseFormValues; categories: { id: string; name: string }[]; instructors: { id: string; name: string }[];
}) {
  const thumb = publicFileUrl("course-media", course?.thumbnail_path);
  return (
    <ActionForm action={saveCourseAction} className="space-y-5">
      {course?.id && <input type="hidden" name="id" value={course.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <TextField name="title" label="Title" required defaultValue={course?.title} maxLength={140} />
        <TextField name="slug" label="URL slug" required defaultValue={course?.slug} hint="Used in the web address, e.g. python-for-beginners" maxLength={80} />
      </div>
      <TextField name="short_description" label="Short description" defaultValue={course?.short_description} maxLength={240} hint="One or two sentences shown on course cards." />
      <TextArea name="description" label="Full description" defaultValue={course?.description} rows={6} />
      <div className="space-y-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {thumb && <img src={thumb} alt="Current thumbnail" className="h-24 rounded-lg border border-line" />}
        <FileUploader kind="media" accept="image/jpeg,image/png,image/webp" label="Thumbnail (JPG, PNG or WebP, up to 5 MB)" pathName="thumbnail_path" initialPath={course?.thumbnail_path} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <SelectField name="category_id" label="Category" defaultValue={course?.category_id} emptyLabel="No category" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <SelectField name="level" label="Level" defaultValue={course?.level ?? "all_levels"} options={LEVELS} />
        <TextField name="language" label="Language" required defaultValue={course?.language ?? "English"} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <TextField name="price_paise" label="Regular price (₹)" required defaultValue={paiseToRupeesInput(course?.price_paise ?? 0)} hint="Enter 0 for a free course." />
        <TextField name="discount_price_paise" label="Discounted price (₹)" defaultValue={paiseToRupeesInput(course?.discount_price_paise)} hint="Optional. Must be lower than the regular price." />
        <TextField name="duration_minutes" label="Duration (minutes)" type="number" min={0} defaultValue={course?.duration_minutes ?? 0} hint="Updates automatically from lesson lengths." />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <TextArea name="learning_outcomes" label="What students will learn" rows={5} defaultValue={course?.learning_outcomes?.join("\n")} hint="One item per line." />
        <TextArea name="prerequisites" label="Prerequisites" rows={5} defaultValue={course?.prerequisites?.join("\n")} hint="One item per line. Leave empty if none." />
      </div>
      <CheckboxGroup name="instructor_ids" label="Instructors" defaultValues={course?.instructor_ids} options={instructors.map((i) => ({ value: i.id, label: i.name }))} />
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField name="status" label="Status" defaultValue={course?.status ?? "draft"} options={STATUSES} hint="Publishing needs at least one published lesson." />
        <div className="pt-6"><CheckboxField name="is_featured" label="Feature on the homepage" defaultChecked={course?.is_featured} /></div>
      </div>
      <SubmitButton>{course?.id ? "Save changes" : "Create course"}</SubmitButton>
    </ActionForm>
  );
}
