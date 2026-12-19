import type { Metadata } from "next";
import Link from "next/link";
import { adminContext } from "@/lib/auth/admin-context";
import { SECTIONS } from "@/lib/admin/sections";
import { SectionForm } from "@/components/admin/section-form";
import { ActionForm, SubmitButton } from "@/components/admin/form";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { deleteSectionRowAction } from "./actions";

export const metadata: Metadata = { title: "Site content", robots: { index: false } };

export default async function AdminSitePage({ searchParams }: PageProps<"/admin/site">) {
  const { db } = await adminContext();
  const raw = (await searchParams).section;
  const key = typeof raw === "string" && SECTIONS[raw] ? raw : "categories";
  const section = SECTIONS[key];
  const { data } = await db.from(section.table).select("*").order(section.orderBy, { ascending: section.orderBy !== "created_at" });
  const rows = (data ?? []) as Record<string, unknown>[];

  return (
    <div className="space-y-6">
      <PageHeader title="Site content" description="Everything on the public website that isn't a course." />
      <nav aria-label="Content sections" className="flex flex-wrap gap-2">
        {Object.values(SECTIONS).map((s) => (
          <Link key={s.key} href={`/admin/site?section=${s.key}`} aria-current={s.key === key ? "page" : undefined}
            className={`rounded-full border px-3 py-1.5 text-sm ${s.key === key ? "border-primary bg-primary text-white" : "border-line hover:bg-surface"}`}>{s.title}</Link>
        ))}
      </nav>
      <p className="text-sm text-muted">{section.description}</p>
      <Card><h2 className="mb-3 text-lg font-semibold">Add to {section.title.toLowerCase()}</h2><SectionForm key={key} section={key} fields={section.fields} submitLabel="Add" /></Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{section.title} ({rows.length})</h2>
        {rows.length === 0 && <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">Nothing here yet.</p>}
        {rows.map((r) => (
          <Card key={String(r.id)} className="space-y-2">
            <details>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 marker:hidden">
                <span className="min-w-0 flex-1 truncate font-medium">{String(r[section.primary] ?? "")}</span>
                {section.publishField && (r[section.publishField] ? <Badge tone="green">Live</Badge> : <Badge>Hidden</Badge>)}
                <span className="text-sm text-primary">Edit</span>
              </summary>
              <div className="mt-4 space-y-4">
                <SectionForm key={String(r.id)} section={key} fields={section.fields} row={r} submitLabel="Save" />
                <ActionForm action={deleteSectionRowAction} confirm="Delete this item? This can't be undone.">
                  <input type="hidden" name="section" value={key} /><input type="hidden" name="id" value={String(r.id)} />
                  <SubmitButton variant="outline" pending="…" className="border-danger text-danger">Delete</SubmitButton>
                </ActionForm>
              </div>
            </details>
          </Card>
        ))}
      </section>
    </div>
  );
}
