import { refund } from "./refund";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminContext } from "@/lib/auth/admin-context";
import { isUuid } from "@/lib/admin/action-helpers";
import { Card, LinkButton, PageHeader, StatusBadge, Table, Td } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Order", robots: { index: false } };
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { db } = await adminContext();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [{ data: o }, { data: items }, { data: payments }] = await Promise.all([
    db.from("orders").select("id,order_number,status,currency,subtotal_paise,discount_paise,total_paise,paid_at,created_at,user_id,coupon:coupons(code),profile:profiles(id,full_name,email)").eq("id", id).maybeSingle(),
    db.from("order_items").select("id,title,price_paise,course_id,bundle_id").eq("order_id", id),
    db.from("payments").select("id,provider,provider_order_id,provider_payment_id,status,amount_paise,refunded_paise,method,failure_reason,created_at").eq("order_id", id).order("created_at"),
  ]);
  if (!o) notFound();
  const student = o.profile as unknown as { id: string; full_name: string | null; email: string | null } | null;
  const coupon = o.coupon as unknown as { code: string } | null;

  return (
    <div className="space-y-6">
      <PageHeader title={`Order ${o.order_number}`} description={`Placed ${when(o.created_at)}`} actions={<LinkButton variant="outline" href="/admin/orders">All orders</LinkButton>} />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-sm text-muted">Status</p><div className="mt-1"><StatusBadge status={o.status} /></div><p className="mt-3 text-sm text-muted">Paid at</p><p className="text-sm">{when(o.paid_at)}</p></Card>
        <Card><p className="text-sm text-muted">Student</p>{student ? <Link href={`/admin/students/${student.id}`} className="font-medium text-primary hover:underline">{student.full_name ?? "Student"}</Link> : "Unknown"}<p className="text-sm text-muted">{student?.email}</p></Card>
        <Card className="space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span>{formatINR(o.subtotal_paise)}</div>
          <div className="flex justify-between"><span className="text-muted">Discount{coupon ? ` (${coupon.code})` : ""}</span>−{formatINR(o.discount_paise)}</div>
          <div className="flex justify-between border-t border-line pt-1 text-base font-semibold"><span>Total</span>{formatINR(o.total_paise)}</div>
        </Card>
      </div>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Items</h2>
        <Table head={["Item", "Price"]} empty="No items.">{(items ?? []).map((i) => <tr key={i.id}><Td>{i.title}{i.bundle_id && <span className="ml-2 text-xs text-muted">Bundle</span>}</Td><Td>{formatINR(i.price_paise)}</Td></tr>)}</Table></section>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Payments and refunds</h2>
        <Table head={["Reference", "Status", "Amount", "Refunded", "Method"]} empty="No payment attempts recorded.">
          {(payments ?? []).map((p) => (
            <tr key={p.id}>
              <Td><div className="font-mono text-xs">{p.provider_payment_id ?? p.provider_order_id ?? "—"}</div><div className="text-xs text-muted">{p.provider} · {when(p.created_at)}</div>{p.failure_reason && <div className="text-xs text-danger">{p.failure_reason}</div>}</Td>
              <Td><StatusBadge status={p.status} /></Td><Td>{formatINR(p.amount_paise)}</Td>
              <Td>{p.refunded_paise > 0 ? formatINR(p.refunded_paise) : "—"}</Td><Td className="capitalize">{p.method ?? "—"}</Td>
            </tr>
          ))}
        </Table>
        <p className="text-sm text-muted">Refunds are reconciled with Razorpay. Full refunds revoke access.</p>{(payments??[]).filter(p=>p.status==="captured"||p.status==="partially_refunded").map(p=><form key={p.id} action={refund} className="rounded-lg border border-line p-4"><input type="hidden" name="payment" value={p.id}/><label><input type="checkbox" required name="confirm" value="yes"/> Confirm refund of remaining balance</label><button className="ml-4 rounded bg-danger px-3 py-2 text-white">Issue refund</button></form>)}</section>
    </div>
  );
}
