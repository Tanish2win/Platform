import type { Metadata } from "next";
import Link from "next/link";
import { adminContext } from "@/lib/auth/admin-context";
import { PageHeader, Pager, StatusBadge, Table, Td } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Orders", robots: { index: false } };
const PAGE = 25;
const STATUSES = ["all", "pending", "paid", "failed", "cancelled", "refunded", "partially_refunded"];

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const { db } = await adminContext();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const status = STATUSES.includes(one(sp.status)) ? one(sp.status) : "all";
  const q = one(sp.q).trim().slice(0, 80).replace(/[^\w@.+\-]/g, "");
  const page = Math.max(1, Math.min(1000, Number.parseInt(one(sp.page), 10) || 1));

  let query = db.from("orders")
    .select("id,order_number,status,total_paise,created_at,paid_at,profile:profiles(full_name,email),payments(provider_payment_id)", { count: "exact" })
    .order("created_at", { ascending: false });
  if (status !== "all") query = query.eq("status", status);
  if (q.includes("@")) {
    const { data: ps } = await db.from("profiles").select("id").ilike("email", `%${q}%`).limit(200);
    query = query.in("user_id", (ps ?? []).map((p) => p.id));
  } else if (q) {
    const { data: pay } = await db.from("payments").select("order_id").or(`provider_payment_id.ilike.%${q}%,provider_order_id.ilike.%${q}%`).limit(200);
    query = query.or(`order_number.ilike.%${q}%${(pay ?? []).length ? `,id.in.(${pay!.map((p) => p.order_id).join(",")})` : ""}`);
  }
  const { data, count, error } = await query.range((page - 1) * PAGE, page * PAGE - 1);
  if (error && error.code !== "PGRST103") throw new Error("Could not load orders");

  return (
    <>
      <PageHeader title="Orders" description="Search by order number, transaction reference or student email." />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Order no., transaction ID or email" aria-label="Search orders" className="h-10 w-72 rounded-lg border border-line bg-bg px-3 text-sm" />
        <select name="status" defaultValue={status} aria-label="Payment status" className="h-10 rounded-lg border border-line bg-bg px-3 text-sm">
          {STATUSES.map((s) => <option key={s} value={s}>{s === "all" ? "All statuses" : s.replace(/_/g, " ")}</option>)}
        </select>
        <button className="h-10 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface">Filter</button>
      </form>
      <Table head={["Order", "Student", "Status", "Total", "Date"]} empty="No orders yet. They appear here once students start paying.">
        {(data ?? []).map((o) => {
          const p = o.profile as unknown as { full_name: string | null; email: string | null } | null;
          return (
            <tr key={o.id}>
              <Td><Link href={`/admin/orders/${o.id}`} className="font-medium text-primary hover:underline">{o.order_number}</Link></Td>
              <Td>{p?.full_name ?? "Student"}<div className="text-xs text-muted">{p?.email}</div></Td>
              <Td><StatusBadge status={o.status} /></Td>
              <Td>{formatINR(o.total_paise)}</Td>
              <Td className="text-muted">{new Date(o.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</Td>
            </tr>
          );
        })}
      </Table>
      <Pager base="/admin/orders" page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / PAGE))} query={{ q, status }} />
    </>
  );
}
