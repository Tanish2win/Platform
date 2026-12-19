import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogFilters } from "@/components/courses/catalog-filters";
import { CourseGrid } from "@/components/courses/course-grid";
import { Pagination } from "@/components/courses/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { buildCatalogHref, parseCatalogParams } from "@/lib/utils/catalog-params";
import { getCatalog } from "@/services/course.service";
import { getCategories } from "@/services/content.service";

export const metadata: Metadata = {
  title: "Courses",
  description: "Browse all Studybelike courses. Filter by category and price.",
  alternates: { canonical: "/courses" },
};

export default function CoursesPage({ searchParams }: PageProps<"/courses">) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Courses</h1>
      <Suspense fallback={<CatalogSkeleton />}><CatalogResults searchParams={searchParams} /></Suspense>
    </div>
  );
}

async function CatalogResults({ searchParams }: { searchParams: PageProps<"/courses">["searchParams"] }) {
  const params = parseCatalogParams(await searchParams);
  const [{ courses, total, totalPages }, categories] = await Promise.all([getCatalog(params), getCategories()]);
  const filtered = !!(params.q || params.category || params.price !== "all");
  return (
    <>
      <CatalogFilters params={params} categories={categories} />
      <p className="text-sm text-muted" aria-live="polite">{total} {total === 1 ? "course" : "courses"}{filtered ? " match your filters" : ""}</p>
      {courses.length ? (
        <>
          <CourseGrid courses={courses} priorityCount={4} />
          <Pagination base="/courses" params={params} totalPages={totalPages} />
        </>
      ) : total > 0 ? (
        <>
          <EmptyState title="That page doesn't exist" body="Go back to the first page of results." href={buildCatalogHref("/courses", { ...params, page: 1 })} cta="Back to page 1" />
        </>
      ) : (
        <EmptyState title="No courses found" body={filtered ? "Try a different search or clear the filters." : "New courses are on the way. Check back soon."}
          href={filtered ? "/courses" : undefined} cta={filtered ? "Clear filters" : undefined} />
      )}
    </>
  );
}

function CatalogSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-72" />)}</div>
    </div>
  );
}
