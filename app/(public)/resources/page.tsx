import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResourceList } from "@/components/courses/resource-list";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategories, getFreeResources } from "@/services/content.service";

export const metadata: Metadata = {
  title: "Free resources",
  description: "Free study notes, worksheets and learning resources you can download.",
  alternates: { canonical: "/resources" },
};

export default function ResourcesPage({ searchParams }: PageProps<"/resources">) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Free resources</h1>
        <p className="text-muted">Notes, worksheets and links that anyone can use. No account needed for public files.</p>
      </div>
      <Suspense fallback={<div className="space-y-3" aria-busy="true"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/resources">["searchParams"] }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.category) ? sp.category[0] : sp.category;
  const category = raw && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(raw) ? raw : "";
  const [categories, resources] = await Promise.all([getCategories(), getFreeResources({ category })]);
  const chip = "rounded-full border px-3 py-1.5 text-sm";
  return (
    <>
      <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
        <Link href="/resources" aria-current={!category ? "true" : undefined} className={`${chip} ${!category ? "border-primary bg-primary text-white" : "border-line hover:bg-surface"}`}>All</Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/resources?category=${c.slug}`} aria-current={category === c.slug ? "true" : undefined}
            className={`${chip} ${category === c.slug ? "border-primary bg-primary text-white" : "border-line hover:bg-surface"}`}>{c.name}</Link>
        ))}
      </nav>
      {resources.length ? <ResourceList resources={resources} /> : <EmptyState title="No resources yet" body="Free resources will appear here once they are published." />}
    </>
  );
}
