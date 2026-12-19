"use client";

import { ActionForm, CheckboxField, SubmitButton, TextArea, TextField } from "./form";
import { saveSectionRowAction } from "@/app/admin/site/actions";
import type { Field } from "@/lib/admin/sections";

export function SectionForm({ section, fields, row, submitLabel }: {
  section: string; fields: Field[]; row?: Record<string, unknown>; submitLabel: string;
}) {
  return (
    <ActionForm action={saveSectionRowAction} className="space-y-3">
      <input type="hidden" name="section" value={section} />
      {row?.id ? <input type="hidden" name="id" value={String(row.id)} /> : null}
      {fields.map((f) => {
        const v = row?.[f.name];
        if (f.type === "checkbox") return <CheckboxField key={f.name} name={f.name} label={f.label} defaultChecked={Boolean(v)} />;
        if (f.type === "textarea") return <TextArea key={f.name} name={f.name} label={f.label} hint={f.hint} required={f.required} maxLength={f.max} rows={3} defaultValue={v as string | null} />;
        return <TextField key={f.name} name={f.name} label={f.label} hint={f.hint} required={f.required} maxLength={f.max} type={f.type === "number" ? "number" : "text"} min={f.type === "number" ? 0 : undefined} defaultValue={v as string | number | null} />;
      })}
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
