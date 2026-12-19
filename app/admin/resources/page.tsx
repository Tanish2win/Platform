import type { Metadata } from "next";
import Link from "next/link";
import { adminContext } from "@/lib/auth/admin-context";
import { Badge, LinkButton, PageHeader, Pager, Table, Td } from "@/components/admin/ui";
import { isUuid } from "@/lib/admin/action-helpers";
import { sanitizeSearch } from "@/lib/utils/catalog-params";
import { formatBytes, kindLabel } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Resources", robots: { index: false } };
const PAGE = 20;
const VIS = ["all", "public", "registered", "purchasers", "specific"];

export default async function AdminResourcesPage({ searchParams }: PageProps<"/admin/resources">) {
  const { db } = await adminContext();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = sanitizeSearch(one(sp.q));
  const vis = VIS.includes(one(sp.visibility)) ? one(sp.visibility) : "all";
  const course = isUuid(one(sp.course)) ? one(sp.course) : "";
  const page = Math.max(1, Math.min(500, Number.parseInt(one(sp.page), 10) || 1));

  let query = db.from("resources")
    .select("id,title,kind,file_size,visibility,is_published,created_at,course:courses(title),category:categories(name)", { count: "exact" })
    .order("created_at", { ascending: false });
  if (q) query = query.ilike("title", `%${q}%`);
  if (vis !== "all") query = query.eq("visibility", vis);
  if (course) query = query.eq("course_id", course);
  const [{ data, count, error }, { data: courses }] = await Promise.all([
    query.range((page - 1) * PAGE, page * PAGE - 1),
    db.from("courses").select("id,title").order("title"),
  ]);
  if (error && error.code !== "PGRST103") throw new Error("Could not load resources");

  return (
    <>
      <PageHeader title="Resources" description="Study materials, downloads and links. Premium files are stored privately and served through short-lived links." actions={<LinkButton href="/admin/resources/new">Add resource</LinkButton>} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search by title" aria-label="Search resources" className="h-10 w-56 rounded-lg border border-line bg-bg px-3 text-sm" />
        <select name="visibility" defaultValue={vis} aria-label="Access" className="h-10 rounded-lg border border-line bg-bg px-3 text-sm">
          {VIS.map((v) => <option key={v} value={v}>{v === "all" ? "Any access" : v[0].toUpperCase() + v.slice(1)}</option>)}
        </select>
        <select name="course" defaultValue={course} aria-label="Course" className="h-10 max-w-60 rounded-lg border border-line bg-bg px-3 text-sm">
          <option value="">Any course</option>{(courses ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <button className="h-10 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface">Filter</button>
      </form>
      <Table head={["Resource", "Type", "Access", "Course", "Status"]} empty="No resources found.">
        {(data ?? []).map((r) => {
          const c = r.course as unknown as { title: string } | null, cat = r.category as unknown as { name: string } | null;
          return (
            <tr key={r.id}>
              <Td><Link href={`/admin/resources/${r.id}`} className="font-medium text-primary hover:underline">{r.title}</Link>
                <div className="text-xs text-muted">{[cat?.name, formatBytes(r.file_size)].filter(Boolean).join(" · ")}</div></Td>
              <Td>{kindLabel[r.kind]}</Td>
              <Td className="capitalize">{r.visibility}</Td>
              <Td className="max-w-48 truncate text-muted">{c?.title ?? "None"}</Td>
              <Td>{r.is_published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}</Td>
            </tr>
          );
        })}
      </Table>
      <Pager base="/admin/resources" page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / PAGE))} query={{ q, visibility: vis, course }} />
    </>
  );
}
