import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getMyOrders } from "@/services/student.service";
import { StatusBadge } from "@/components/admin/ui";
import { EmptyState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Orders", robots: { index: false } };

export default async function MyOrdersPage() {
  const { user } = await requireUser();
  const orders = await getMyOrders(user.id);
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
      {orders.length === 0 ? <EmptyState title="No orders yet" body="Your purchases and receipts will appear here." href="/courses" cta="Browse courses" /> : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg p-4">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{(o.order_items as { title: string }[]).map((i) => i.title).join(", ") || "Order"}</p>
                <p className="text-xs text-muted">{o.order_number} · {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
              <div className="flex items-center gap-4"><StatusBadge status={o.status} /><span className="font-semibold">{formatINR(o.total_paise)}</span>
                <Link href={`/dashboard/orders/${o.id}`} className="text-sm text-primary hover:underline">{o.status === "paid" ? "Receipt" : "Details"}</Link></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
