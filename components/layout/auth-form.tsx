"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import type { ActionState } from "@/lib/validations/auth";

type FieldDef = { name: string; label: string; type: string; autoComplete?: string; hint?: string };

export function AuthForm({
  action, fields, submitLabel, pendingLabel, hidden,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  fields: FieldDef[]; submitLabel: string; pendingLabel: string; hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {fields.map((f) => (
        <Field key={f.name} {...f} required errors={state.fieldErrors?.[f.name]} />
      ))}
      <FormMessage error={state.error} success={state.success} />
      <Button type="submit" className="w-full" disabled={pending}>{pending ? pendingLabel : submitLabel}</Button>
    </form>
  );
}
