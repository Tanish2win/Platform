import type { Metadata } from "next";
import { adminContext } from "@/lib/auth/admin-context";
import { CourseForm } from "@/components/admin/course-form";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "New course", robots: { index: false } };

export default async function NewCoursePage() {
  const { db } = await adminContext();
  const [{ data: categories }, { data: instructors }] = await Promise.all([
    db.from("categories").select("id,name").order("sort_order").order("name"),
    db.from("instructors").select("id,name").order("name"),
  ]);
  return (
    <>
      <PageHeader title="New course" description="Start with the basics. You'll add modules and lessons next." />
      <Card><CourseForm categories={categories ?? []} instructors={instructors ?? []} /></Card>
    </>
  );
}
