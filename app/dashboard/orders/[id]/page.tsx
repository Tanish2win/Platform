import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { isUuid } from "@/lib/admin/action-helpers";
import { getMyOrder } from "@/services/student.service";
import { StatusBadge } from "@/components/admin/ui";
import { PrintButton } from "@/components/dashboard/print-button";
import { SITE_NAME } from "@/lib/config";
import { formatINR } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Receipt", robots: { index: false } };
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

export default async function ReceiptPage({ params }: PageProps<"/dashboard/orders/[id]">) {
  const { user, profile } = await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const o = await getMyOrder(user.id, id);
  if (!o) notFound();
  const coupon = o.coupon as unknown as { code: string } | null;
  const items = o.order_items as { id: string; title: string; price_paise: number }[];
  const payments = o.payments as { id: string; provider_payment_id: string | null; provider_order_id: string | null; status: string; method: string | null; amount_paise: number; refunded_paise: number }[];
  const paid = payments.find((p) => p.status === "captured" || p.status === "refunded" || p.status === "partially_refunded");

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-between print:hidden"><Link href="/dashboard/orders" className="text-sm text-primary hover:underline">← All orders</Link><PrintButton /></div>
      <article className="space-y-6 rounded-2xl border border-line bg-bg p-6 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-lg font-semibold">{SITE_NAME}</p><p className="text-sm text-muted">{o.paid_at ? "Payment receipt" : "Order summary"}</p></div>
          <div className="text-right text-sm"><p className="font-mono font-medium">{o.order_number}</p><p className="text-muted">{when(o.created_at)}</p><div className="mt-1"><StatusBadge status={o.status} /></div></div>
        </header>
        <p className="text-sm"><span className="text-muted">Billed to </span>{profile.full_name ?? "Student"}</p>
        <table className="w-full text-sm"><thead className="border-b border-line text-left text-muted"><tr><th className="py-2 font-medium">Item</th><th className="py-2 text-right font-medium">Amount</th></tr></thead>
          <tbody className="divide-y divide-line">{items.map((i) => <tr key={i.id}><td className="py-2">{i.title}</td><td className="py-2 text-right">{formatINR(i.price_paise)}</td></tr>)}</tbody></table>
        <dl className="ml-auto max-w-xs space-y-1 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatINR(o.subtotal_paise)}</dd></div>
          {o.discount_paise > 0 && <div className="flex justify-between"><dt className="text-muted">Discount{coupon ? ` (${coupon.code})` : ""}</dt><dd>−{formatINR(o.discount_paise)}</dd></div>}
          <div className="flex justify-between border-t border-line pt-1 text-base font-semibold"><dt>Total</dt><dd>{formatINR(o.total_paise)}</dd></div>
          {paid && paid.refunded_paise > 0 && <div className="flex justify-between text-danger"><dt>Refunded</dt><dd>{formatINR(paid.refunded_paise)}</dd></div>}
        </dl>
        <footer className="space-y-1 border-t border-line pt-4 text-xs text-muted">
          {paid && <p>Paid via {paid.method ?? "online payment"} · Transaction ref {paid.provider_payment_id ?? paid.provider_order_id}</p>}
          {o.paid_at && <p>Paid on {when(o.paid_at)}</p>}
          <p>This receipt confirms your payment. It is not a tax invoice.</p>
        </footer>
      </article>
    </div>
  );
}
