import type { Metadata } from "next";
import { adminContext } from "@/lib/auth/admin-context";
import { CouponForm } from "@/components/admin/coupon-form";
import { ActionForm, SubmitButton } from "@/components/admin/form";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils/format";
import { deleteCouponAction, toggleCouponAction } from "./actions";

export const metadata: Metadata = { title: "Coupons", robots: { index: false } };
/** Request-time clock, kept outside the component so render stays pure. */
const currentTime = () => Date.now();
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : null);

export default async function AdminCouponsPage({ searchParams }: PageProps<"/admin/coupons">) {
  const { db } = await adminContext();
  const created = (await searchParams).created === "1";
  const [{ data: coupons }, { data: courses }, { data: links }] = await Promise.all([
    db.from("coupons").select("*").order("created_at", { ascending: false }),
    db.from("courses").select("id,title").order("title"),
    db.from("coupon_courses").select("coupon_id,course_id"),
  ]);
  const now = currentTime();

  return (
    <div className="space-y-6">
      <PageHeader title="Coupons" description="Discount codes for checkout. Used coupons can be deactivated but not deleted." />
      {created && <p role="status" className="rounded-lg border border-success px-3 py-2 text-sm text-success">Coupon created.</p>}
      <Card><h2 className="mb-4 text-lg font-semibold">New coupon</h2><CouponForm courses={courses ?? []} /></Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">All coupons</h2>
        {(coupons ?? []).length === 0 && <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">No coupons yet.</p>}
        {(coupons ?? []).map((c) => {
          const expired = c.expires_at && Date.parse(c.expires_at) < now;
          const upcoming = c.starts_at && Date.parse(c.starts_at) > now;
          const exhausted = c.usage_limit !== null && c.times_redeemed >= c.usage_limit;
          const live = c.is_active && !expired && !upcoming && !exhausted;
          const courseIds = (links ?? []).filter((l) => l.coupon_id === c.id).map((l) => l.course_id);
          return (
            <Card key={c.id} className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-base font-semibold">{c.code}</span>
                <span className="text-sm">{c.discount_type === "percent" ? `${c.discount_value}% off` : `${formatINR(c.discount_value)} off`}</span>
                {live ? <Badge tone="green">Live</Badge> : expired ? <Badge tone="red">Expired</Badge> : exhausted ? <Badge tone="amber">Used up</Badge> : upcoming ? <Badge tone="blue">Scheduled</Badge> : <Badge>Inactive</Badge>}
                <span className="text-sm text-muted">Used {c.times_redeemed}{c.usage_limit !== null ? ` of ${c.usage_limit}` : ""} times{when(c.expires_at) ? ` · expires ${when(c.expires_at)}` : ""}{courseIds.length ? ` · ${courseIds.length} course(s)` : " · all courses"}</span>
                <div className="ml-auto flex gap-2">
                  <ActionForm action={toggleCouponAction} hideMessage><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={String(!c.is_active)} />
                    <SubmitButton variant="outline" pending="…">{c.is_active ? "Deactivate" : "Activate"}</SubmitButton></ActionForm>
                  <ActionForm action={deleteCouponAction} confirm={`Delete coupon ${c.code}?`}><input type="hidden" name="id" value={c.id} />
                    <SubmitButton variant="outline" pending="…" className="border-danger text-danger">Delete</SubmitButton></ActionForm>
                </div>
              </div>
              <details><summary className="cursor-pointer text-sm font-medium text-primary">Edit</summary>
                <div className="mt-3"><CouponForm courses={courses ?? []} coupon={{ ...c, course_ids: courseIds }} /></div></details>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
