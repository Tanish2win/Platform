import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminContext } from "@/lib/auth/admin-context";
import { isUuid } from "@/lib/admin/action-helpers";
import { ActionForm, SubmitButton } from "@/components/admin/form";
import { Badge, Card, LinkButton, PageHeader, StatusBadge, Table, Td } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils/format";
import { setStudentStatusAction } from "../actions";

export const metadata: Metadata = { title: "Student", robots: { index: false } };
const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function StudentPage({ params }: PageProps<"/admin/students/[id]">) {
  const { db, user } = await adminContext();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [{ data: p }, { data: enrollments }, { data: orders }, { data: roles }] = await Promise.all([
    db.from("profiles").select("id,full_name,email,phone,status,created_at").eq("id", id).maybeSingle(),
    db.from("enrollments").select("id,status,enrolled_at,course:courses(id,title)").eq("user_id", id).order("enrolled_at", { ascending: false }),
    db.from("orders").select("id,order_number,status,total_paise,created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(25),
    db.from("user_roles").select("roles(name)").eq("user_id", id),
  ]);
  if (!p) notFound();
  const isAdmin = (roles ?? []).some((r) => (r.roles as unknown as { name: string } | null)?.name === "admin");
  const protectedAccount = isAdmin || p.id === user.id;
  const next = p.status === "active" ? "suspended" : "active";

  return (
    <div className="space-y-6">
      <PageHeader title={p.full_name ?? "Student"} description={p.email ?? ""} actions={<LinkButton variant="outline" href="/admin/students">All students</LinkButton>} />
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-3"><StatusBadge status={p.status} />{isAdmin && <Badge tone="blue">Administrator</Badge>}
          <span className="text-sm text-muted">Joined {date(p.created_at)}{p.phone ? ` · ${p.phone}` : ""}</span></div>
        {protectedAccount ? <p className="text-sm text-muted">{p.id === user.id ? "This is your own account." : "Administrator accounts can't be suspended here."}</p> : (
          <ActionForm action={setStudentStatusAction} confirm={next === "suspended" ? "Suspend this student? They will be signed out and unable to log in or access any course." : "Reactivate this student's account?"}>
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value={next} />
            <SubmitButton variant={next === "suspended" ? "outline" : "primary"} className={next === "suspended" ? "border-danger text-danger" : ""}>{next === "suspended" ? "Suspend account" : "Reactivate account"}</SubmitButton>
          </ActionForm>
        )}
      </Card>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Enrolled courses</h2>
        <Table head={["Course", "Status", "Enrolled"]} empty="Not enrolled in any course.">
          {(enrollments ?? []).map((e) => {
            const c = e.course as unknown as { id: string; title: string } | null;
            return <tr key={e.id}><Td>{c ? <Link className="text-primary hover:underline" href={`/admin/courses/${c.id}`}>{c.title}</Link> : "Deleted course"}</Td><Td><StatusBadge status={e.status} /></Td><Td className="text-muted">{date(e.enrolled_at)}</Td></tr>;
          })}
        </Table></section>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Orders</h2>
        <Table head={["Order", "Status", "Total", "Date"]} empty="No orders yet.">
          {(orders ?? []).map((o) => <tr key={o.id}><Td><Link className="font-medium text-primary hover:underline" href={`/admin/orders/${o.id}`}>{o.order_number}</Link></Td><Td><StatusBadge status={o.status} /></Td><Td>{formatINR(o.total_paise)}</Td><Td className="text-muted">{date(o.created_at)}</Td></tr>)}
        </Table></section>
    </div>
  );
}
