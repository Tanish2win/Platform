"use server";

import { redirect } from "next/navigation";
import { adminContext } from "@/lib/auth/admin-context";
import { formToObject, isUuid, refreshAdmin, stateFrom, zodState } from "@/lib/admin/action-helpers";
import { couponSchema } from "@/lib/validations/admin";
import * as svc from "@/services/admin/coupons";
import type { ActionState } from "@/lib/validations/auth";

export async function saveCouponAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const parsed = couponSchema.safeParse(formToObject(fd, ["course_ids"]));
  if (!parsed.success) return zodState(parsed.error);
  const id = fd.get("id");
  if (!id) {
    const r = await svc.createCoupon(db, parsed.data);
    if (!r.ok) return stateFrom(r, "");
    redirect("/admin/coupons?created=1");
  }
  if (!isUuid(id)) return { error: "Invalid request." };
  const r = await svc.updateCoupon(db, id, parsed.data);
  if (r.ok) refreshAdmin();
  return stateFrom(r, "Coupon saved.");
}

export async function toggleCouponAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id");
  if (!isUuid(id)) return { error: "Invalid request." };
  const r = await svc.setCouponActive(db, id, fd.get("active") === "true");
  if (r.ok) refreshAdmin();
  return stateFrom(r, "Updated.");
}

export async function deleteCouponAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const id = fd.get("id");
  if (!isUuid(id)) return { error: "Invalid request." };
  const r = await svc.deleteCoupon(db, id);
  if (r.ok) refreshAdmin();
  return stateFrom(r, "Coupon deleted.");
}
