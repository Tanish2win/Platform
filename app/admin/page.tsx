import type { Metadata } from "next";
import Link from "next/link";
import { adminContext } from "@/lib/auth/admin-context";
import { Card, PageHeader, StatusBadge, Table, Td } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { formatINR } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default async function AdminPage() {
  const { db } = await adminContext();
  const [stats, revenue, recent, popular, newest] = await Promise.all([
    db.rpc("admin_stats"),
    db.rpc("admin_monthly_revenue", { p_months: 12 }),
    db.from("orders").select("id,order_number,status,total_paise,created_at,profile:profiles(full_name)").order("created_at", { ascending: false }).limit(6),
    db.from("courses").select("id,title,enrollment_count").eq("status", "published").order("enrollment_count", { ascending: false }).limit(5),
    db.from("profiles").select("id,full_name,email,created_at").order("created_at", { ascending: false }).limit(6),
  ]);
  if (stats.error) throw new Error("Could not load dashboard statistics");
  const s = stats.data as { students: number; published_courses: number; enrollments: number; orders: number; paid_orders: number; revenue_paise: number };

  const cards = [
    { label: "Students", value: s.students }, { label: "Published courses", value: s.published_courses },
    { label: "Active enrolments", value: s.enrollments }, { label: "Orders", value: `${s.paid_orders} paid / ${s.orders}` },
    { label: "Revenue (verified payments)", value: formatINR(s.revenue_paise) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="Revenue counts only orders marked paid after server-side payment verification." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => <Card key={c.label}><p className="text-sm text-muted">{c.label}</p><p className="mt-1 text-2xl font-semibold tracking-tight">{c.value}</p></Card>)}
      </div>
      <Card><h2 className="mb-4 text-lg font-semibold">Monthly revenue</h2><RevenueChart data={(revenue.data ?? []) as { month: string; revenue_paise: number; orders: number }[]} /></Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3"><h2 className="text-lg font-semibold">Recent transactions</h2>
          <Table head={["Order", "Status", "Total", "Date"]} empty="No orders yet.">
            {(recent.data ?? []).map((o) => <tr key={o.id}><Td><Link href={`/admin/orders/${o.id}`} className="font-medium text-primary hover:underline">{o.order_number}</Link><div className="text-xs text-muted">{(o.profile as unknown as { full_name: string | null } | null)?.full_name}</div></Td><Td><StatusBadge status={o.status} /></Td><Td>{formatINR(o.total_paise)}</Td><Td className="text-muted">{day(o.created_at)}</Td></tr>)}
          </Table></section>
        <section className="space-y-3"><h2 className="text-lg font-semibold">Popular courses</h2>
          <Table head={["Course", "Students"]} empty="No published courses yet.">
            {(popular.data ?? []).map((c) => <tr key={c.id}><Td><Link href={`/admin/courses/${c.id}`} className="font-medium text-primary hover:underline">{c.title}</Link></Td><Td>{c.enrollment_count}</Td></tr>)}
          </Table></section>
      </div>
      <section className="space-y-3"><h2 className="text-lg font-semibold">New registrations</h2>
        <Table head={["Student", "Joined"]} empty="No registrations yet.">
          {(newest.data ?? []).map((p) => <tr key={p.id}><Td><Link href={`/admin/students/${p.id}`} className="font-medium text-primary hover:underline">{p.full_name ?? "No name"}</Link><div className="text-xs text-muted">{p.email}</div></Td><Td className="text-muted">{day(p.created_at)}</Td></tr>)}
        </Table></section>
    </div>
  );
}
