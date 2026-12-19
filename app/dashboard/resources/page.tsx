import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getMyResources, type MyResource } from "@/services/student.service";
import { ResourceList } from "@/components/courses/resource-list";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "My resources", robots: { index: false } };

export default async function MyResourcesPage() {
  await requireUser();
  const all = await getMyResources();
  const toItem = (r: MyResource) => ({ id: r.id, title: r.title, description: r.description, kind: r.kind, file_size: r.file_size, created_at: "", category: r.category ? { name: r.category.name, slug: "" } : null });
  const groups = [
    { title: "From my courses", items: all.filter((r) => r.visibility === "purchasers") },
    { title: "Shared with me", items: all.filter((r) => r.visibility === "specific") },
    { title: "Members' and free resources", items: all.filter((r) => r.visibility === "registered" || r.visibility === "public") },
  ].filter((g) => g.items.length);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <div><h1 className="text-2xl font-semibold tracking-tight">My resources</h1><p className="text-sm text-muted">Everything you can download, based on your courses and account.</p></div>
      {groups.length === 0 && <EmptyState title="No resources yet" body="Study materials from your courses and free downloads will appear here." href="/resources" cta="Browse free resources" />}
      {groups.map((g) => (
        <section key={g.title} className="space-y-3"><h2 className="text-lg font-semibold">{g.title}</h2>
          {g.title === "From my courses" ? (
            <div className="space-y-6">{[...new Set(g.items.map((r) => r.course?.title ?? "Other"))].map((course) => (
              <div key={course} className="space-y-2"><p className="text-sm font-medium text-muted">{course}</p><ResourceList resources={g.items.filter((r) => (r.course?.title ?? "Other") === course).map(toItem)} /></div>
            ))}</div>
          ) : <ResourceList resources={g.items.map(toItem)} />}
        </section>
      ))}
    </div>
  );
}
