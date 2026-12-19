import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminContext } from "@/lib/auth/admin-context";
import { isUuid } from "@/lib/admin/action-helpers";
import { CourseForm } from "@/components/admin/course-form";
import { CurriculumBuilder, type BuilderModule } from "@/components/admin/curriculum-builder";
import { ActionForm, SubmitButton } from "@/components/admin/form";
import { Card, LinkButton, PageHeader, StatusBadge } from "@/components/admin/ui";
import { deleteCourseAction, setCourseStatusAction } from "../actions";

export const metadata: Metadata = { title: "Edit course", robots: { index: false } };

function StatusButton({ id, status, children, variant }: { id: string; status: string; children: React.ReactNode; variant?: "primary" | "outline" }) {
  return (
    <ActionForm action={setCourseStatusAction} hideMessage={false} className="space-y-2">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={status} />
      <SubmitButton variant={variant}>{children}</SubmitButton>
    </ActionForm>
  );
}

export default async function EditCoursePage({ params, searchParams }: PageProps<"/admin/courses/[id]">) {
  const { db } = await adminContext();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const created = (await searchParams).created === "1";

  const [{ data: course }, { data: categories }, { data: instructors }, { data: linked }, { data: modules }, { count: resourceCount }] = await Promise.all([
    db.from("courses").select("*").eq("id", id).maybeSingle(),
    db.from("categories").select("id,name").order("sort_order").order("name"),
    db.from("instructors").select("id,name").order("name"),
    db.from("course_instructors").select("instructor_id").eq("course_id", id),
    db.from("modules").select("id,title,position,lessons(id,title,description,position,video_provider,video_id,duration_seconds,is_free_preview,is_published)").eq("course_id", id).order("position"),
    db.from("resources").select("id", { count: "exact", head: true }).eq("course_id", id),
  ]);
  if (!course) notFound();

  const builder: BuilderModule[] = (modules ?? []).map((m) => ({
    ...m, lessons: [...(m.lessons as BuilderModule["lessons"])].sort((a, b) => a.position - b.position),
  }));

  return (
    <div className="space-y-6">
      <PageHeader title={course.title} description={`/${course.slug}`}
        actions={<>{course.status === "published" && <LinkButton variant="outline" href={`/courses/${course.slug}`}>View on website</LinkButton>}<LinkButton variant="outline" href="/admin/courses">All courses</LinkButton></>} />
      {created && <p role="status" className="rounded-lg border border-success px-3 py-2 text-sm text-success">Course created. Add modules and lessons below, then publish.</p>}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><h2 className="text-lg font-semibold">Visibility</h2><StatusBadge status={course.status} /></div>
          <div className="flex flex-wrap gap-2">
            {course.status !== "published" && <StatusButton id={course.id} status="published">Publish</StatusButton>}
            {course.status === "published" && <StatusButton id={course.id} status="draft" variant="outline">Unpublish</StatusButton>}
            {course.status !== "archived" && <StatusButton id={course.id} status="archived" variant="outline">Archive</StatusButton>}
          </div>
        </div>
        <p className="text-sm text-muted">Only published courses appear on the website. Archiving hides a course but keeps its students and orders.</p>
      </Card>

      <Card><h2 className="mb-4 text-lg font-semibold">Details</h2>
        <CourseForm categories={categories ?? []} instructors={instructors ?? []}
          course={{ ...course, instructor_ids: (linked ?? []).map((l) => l.instructor_id) }} />
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Curriculum</h2>
          <Link href={`/admin/resources?course=${course.id}`} className="text-sm text-primary hover:underline">{resourceCount ?? 0} resource(s) attached →</Link>
        </div>
        <CurriculumBuilder courseId={course.id} modules={builder} />
      </Card>

      <Card className="space-y-3 border-danger/40">
        <h2 className="text-lg font-semibold text-danger">Delete course</h2>
        <p className="text-sm text-muted">Only possible while the course has no orders or enrolled students; otherwise archive it.</p>
        <ActionForm action={deleteCourseAction} confirm={`Permanently delete "${course.title}" with all its modules and lessons?`}>
          <input type="hidden" name="id" value={course.id} />
          <SubmitButton variant="outline" className="border-danger text-danger">Delete course</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
