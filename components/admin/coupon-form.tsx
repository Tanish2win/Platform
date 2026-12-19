"use client";

import { useState } from "react";
import { ActionForm, CheckboxField, CheckboxGroup, SelectField, SubmitButton, TextField } from "./form";
import { saveCouponAction } from "@/app/admin/coupons/actions";
import { isoToLocalDateTime, paiseToRupeesInput } from "@/lib/utils/admin-forms";

export type CouponValues = {
  id?: string; code?: string; discount_type?: string; discount_value?: number; max_discount_paise?: number | null;
  starts_at?: string | null; expires_at?: string | null; usage_limit?: number | null; per_user_limit?: number; is_active?: boolean; course_ids?: string[];
};

export function CouponForm({ coupon, courses }: { coupon?: CouponValues; courses: { id: string; title: string }[] }) {
  const [type, setType] = useState(coupon?.discount_type ?? "percent");
  const value = coupon?.discount_value === undefined ? "" : coupon.discount_type === "fixed" ? paiseToRupeesInput(coupon.discount_value) : String(coupon.discount_value);
  return (
    <ActionForm action={saveCouponAction} className="space-y-4">
      {coupon?.id && <input type="hidden" name="id" value={coupon.id} />}
      <div className="grid gap-4 md:grid-cols-3">
        <TextField name="code" label="Code" required defaultValue={coupon?.code} hint="Letters, numbers, - and _. Students type this at checkout." maxLength={32} />
        <SelectField name="discount_type" label="Discount type" value={type} onChange={setType} options={[{ value: "percent", label: "Percentage off" }, { value: "fixed", label: "Fixed amount off (₹)" }]} />
        <TextField key={type} name="discount_value" label={type === "percent" ? "Percent (1-100)" : "Amount (₹)"} required defaultValue={value} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {type === "percent" && <TextField name="max_discount" label="Maximum discount (₹)" defaultValue={paiseToRupeesInput(coupon?.max_discount_paise)} hint="Optional cap for percentage coupons." />}
        <TextField name="starts_at" label="Starts (IST)" type="datetime-local" defaultValue={isoToLocalDateTime(coupon?.starts_at)} />
        <TextField name="expires_at" label="Expires (IST)" type="datetime-local" defaultValue={isoToLocalDateTime(coupon?.expires_at)} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <TextField name="usage_limit" label="Total uses allowed" type="number" min={1} defaultValue={coupon?.usage_limit} hint="Leave empty for unlimited." />
        <TextField name="per_user_limit" label="Uses per student" type="number" min={1} defaultValue={coupon?.per_user_limit ?? 1} />
        <div className="pt-6"><CheckboxField name="is_active" label="Active" defaultChecked={coupon ? coupon.is_active : true} /></div>
      </div>
      <CheckboxGroup name="course_ids" label="Restrict to these courses (leave all unticked for every course)" defaultValues={coupon?.course_ids} options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      <SubmitButton>{coupon?.id ? "Save coupon" : "Create coupon"}</SubmitButton>
    </ActionForm>
  );
}
