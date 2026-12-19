import type { z } from "zod";
import { couponSchema } from "@/lib/validations/admin";
import { dbError, fail, ok, type Db, type Result } from "./result";

type CouponInput = z.infer<typeof couponSchema>;
const DUP = "A coupon with that code already exists.";

/** Percent stays as typed; fixed amounts are entered in rupees and stored as paise. */
function couponRow(c: CouponInput) {
  const value = c.discount_type === "fixed" ? Math.round(c.discount_value * 100) : Math.round(c.discount_value);
  return {
    code: c.code, discount_type: c.discount_type, discount_value: value,
    max_discount_paise: c.discount_type === "percent" ? c.max_discount : null,
    starts_at: c.starts_at, expires_at: c.expires_at, usage_limit: c.usage_limit,
    per_user_limit: c.per_user_limit, is_active: c.is_active,
  };
}

async function setCourses(db: Db, couponId: string, courseIds: string[]) {
  const del = await db.from("coupon_courses").delete().eq("coupon_id", couponId);
  if (del.error) return del.error;
  if (!courseIds.length) return null;
  return (await db.from("coupon_courses").insert(courseIds.map((course_id) => ({ coupon_id: couponId, course_id })))).error;
}

export async function createCoupon(db: Db, input: CouponInput): Promise<Result<{ id: string }>> {
  const { data, error } = await db.from("coupons").insert(couponRow(input)).select("id").single();
  if (error) return dbError(error, { unique: DUP });
  const e = await setCourses(db, data.id, input.course_ids);
  return e ? dbError(e, { reference: "One of the selected courses no longer exists." }) : ok(data);
}

export async function updateCoupon(db: Db, id: string, input: CouponInput): Promise<Result> {
  const { data: existing } = await db.from("coupons").select("code, times_redeemed").eq("id", id).maybeSingle();
  if (!existing) return fail("Coupon not found.");
  if (existing.times_redeemed > 0 && existing.code.toLowerCase() !== input.code.toLowerCase())
    return fail("This coupon has been used, so its code can't be changed.");
  const { error } = await db.from("coupons").update(couponRow(input)).eq("id", id);
  if (error) return dbError(error, { unique: DUP });
  const e = await setCourses(db, id, input.course_ids);
  return e ? dbError(e) : ok(undefined);
}

export async function setCouponActive(db: Db, id: string, active: boolean): Promise<Result> {
  const { error } = await db.from("coupons").update({ is_active: active }).eq("id", id);
  return error ? dbError(error) : ok(undefined);
}

export async function deleteCoupon(db: Db, id: string): Promise<Result> {
  const { data } = await db.from("coupons").select("times_redeemed").eq("id", id).maybeSingle();
  if (!data) return fail("Coupon not found.");
  if (data.times_redeemed > 0) return fail("This coupon has been used. Deactivate it instead of deleting it.");
  const { error } = await db.from("coupons").delete().eq("id", id);
  return error ? dbError(error) : ok(undefined);
}
