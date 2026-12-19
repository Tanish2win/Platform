import type { Metadata } from "next";
import Link from "next/link";
import { adminContext } from "@/lib/auth/admin-context";
import { Badge, LinkButton, PageHeader, Pager, StatusBadge, Table, Td } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils/format";
import { sanitizeSearch } from "@/lib/utils/catalog-params";

export const metadata: Metadata = { title: "Courses", robots: { index: false } };
const PAGE = 20;
const STATUSES = ["all", "draft", "published", "archived"];

export default async function AdminCoursesPage({ searchParams }: PageProps<"/admin/courses">) {
  const { db } = await adminContext();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const status = STATUSES.includes(one(sp.status)) ? one(sp.status) : "all";
  const q = sanitizeSearch(one(sp.q));
  const page = Math.max(1, Math.min(500, Number.parseInt(one(sp.page), 10) || 1));

  let query = db.from("courses")
    .select("id,title,slug,status,price_paise,effective_price_paise,enrollment_count,is_featured,updated_at,category:categories(name)", { count: "exact" })
    .order("updated_at", { ascending: false });
  if (status !== "all") query = query.eq("status", status);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data, count, error } = await query.range((page - 1) * PAGE, page * PAGE - 1);
  if (error && error.code !== "PGRST103") throw new Error("Could not load courses");
  const rows = data ?? [];

  return (
    <>
      <PageHeader title="Courses" description="Create courses, build the curriculum and control what students can see." actions={<LinkButton href="/admin/courses/new">New course</LinkButton>} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search by title" aria-label="Search courses" className="h-10 w-60 rounded-lg border border-line bg-bg px-3 text-sm" />
        <select name="status" defaultValue={status} aria-label="Status" className="h-10 rounded-lg border border-line bg-bg px-3 text-sm">
          {STATUSES.map((s) => <option key={s} value={s}>{s === "all" ? "All statuses" : s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
        <button className="h-10 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface">Filter</button>
      </form>
      <Table head={["Course", "Status", "Price", "Students", "Updated"]} empty="No courses match. Create your first course to get started.">
        {rows.map((c) => {
          const cat = c.category as unknown as { name: string } | null;
          return (
            <tr key={c.id}>
              <Td>
                <Link href={`/admin/courses/${c.id}`} className="font-medium text-primary hover:underline">{c.title}</Link>
                <div className="flex items-center gap-2 text-xs text-muted">/{c.slug}{cat && <span>· {cat.name}</span>}{c.is_featured && <Badge tone="blue">Featured</Badge>}</div>
              </Td>
              <Td><StatusBadge status={c.status} /></Td>
              <Td>{c.effective_price_paise === 0 ? "Free" : formatINR(c.effective_price_paise)}{c.effective_price_paise < c.price_paise && <s className="ml-1 text-xs text-muted">{formatINR(c.price_paise)}</s>}</Td>
              <Td>{c.enrollment_count}</Td>
              <Td className="text-muted">{new Date(c.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</Td>
            </tr>
          );
        })}
      </Table>
      <Pager base="/admin/courses" page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / PAGE))} query={{ q, status }} />
    </>
  );
}
