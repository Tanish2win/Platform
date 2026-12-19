import type { Metadata } from "next";
import Link from "next/link";
import { adminContext } from "@/lib/auth/admin-context";
import { Badge, PageHeader, Pager, StatusBadge, Table, Td } from "@/components/admin/ui";
import { sanitizeSearch } from "@/lib/utils/catalog-params";

export const metadata: Metadata = { title: "Students", robots: { index: false } };
const PAGE = 25;

export default async function AdminStudentsPage({ searchParams }: PageProps<"/admin/students">) {
  const { db } = await adminContext();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = sanitizeSearch(one(sp.q));
  const status = ["active", "suspended"].includes(one(sp.status)) ? one(sp.status) : "all";
  const page = Math.max(1, Math.min(1000, Number.parseInt(one(sp.page), 10) || 1));

  let query = db.from("profiles")
    .select("id,full_name,email,status,created_at,enrollments(count),user_roles(roles(name))", { count: "exact" })
    .order("created_at", { ascending: false });
  if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`);
  if (status !== "all") query = query.eq("status", status);
  const { data, count, error } = await query.range((page - 1) * PAGE, page * PAGE - 1);
  if (error && error.code !== "PGRST103") throw new Error("Could not load students");

  return (
    <>
      <PageHeader title="Students" description={`${count ?? 0} account${count === 1 ? "" : "s"}`} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search students" className="h-10 w-64 rounded-lg border border-line bg-bg px-3 text-sm" />
        <select name="status" defaultValue={status} aria-label="Status" className="h-10 rounded-lg border border-line bg-bg px-3 text-sm">
          <option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option>
        </select>
        <button className="h-10 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface">Filter</button>
      </form>
      <Table head={["Student", "Status", "Courses", "Joined"]} empty="No students match.">
        {(data ?? []).map((s) => {
          const roles = (s.user_roles as unknown as { roles: { name: string } | null }[]).flatMap((r) => r.roles?.name ?? []);
          const n = (s.enrollments as unknown as { count: number }[])[0]?.count ?? 0;
          return (
            <tr key={s.id}>
              <Td><Link href={`/admin/students/${s.id}`} className="font-medium text-primary hover:underline">{s.full_name ?? "No name"}</Link>
                {roles.includes("admin") && <span className="ml-2"><Badge tone="blue">Admin</Badge></span>}
                <div className="text-xs text-muted">{s.email}</div></Td>
              <Td><StatusBadge status={s.status} /></Td>
              <Td>{n}</Td>
              <Td className="text-muted">{new Date(s.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</Td>
            </tr>
          );
        })}
      </Table>
      <Pager base="/admin/students" page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / PAGE))} query={{ q, status }} />
    </>
  );
}
