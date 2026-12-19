"use client";

import { createContext, useActionState, useContext, useId } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { cn } from "@/lib/utils/cn";
import type { ActionState } from "@/lib/validations/auth";

const Ctx = createContext<ActionState>({});

export function ActionForm({
  action, children, className, confirm, hideMessage = false,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  children: React.ReactNode; className?: string; confirm?: string; hideMessage?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <Ctx.Provider value={state}>
      <form action={formAction} className={className} noValidate
        onSubmit={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}>
        {children}
        {!hideMessage && <FormMessage error={state.error} success={state.success} />}
      </form>
    </Ctx.Provider>
  );
}

export function SubmitButton({
  children, pending: pendingLabel, variant, size, className,
}: { children: React.ReactNode; pending?: string; variant?: "primary" | "outline" | "ghost"; size?: "md" | "lg"; className?: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant={variant} size={size} className={className} disabled={pending}>{pending ? pendingLabel ?? "Saving…" : children}</Button>;
}

const input = "w-full rounded-lg border bg-bg px-3 text-sm placeholder:text-muted";
function Wrap({ name, label, hint, children }: { name: string; label: string; hint?: string; children: (a: { id: string; invalid: boolean; describedBy?: string }) => React.ReactNode }) {
  const state = useContext(Ctx);
  const id = useId();
  const errs = state.fieldErrors?.[name];
  const describedBy = errs?.length ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children({ id, invalid: !!errs?.length, describedBy })}
      {errs?.length ? <p id={`${id}-err`} className="text-sm text-danger">{errs[0]}</p> : hint ? <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

type Common = { name: string; label: string; hint?: string; required?: boolean };
export function TextField({ name, label, hint, required, defaultValue, type = "text", placeholder, maxLength, step, min }: Common & { defaultValue?: string | number | null; type?: string; placeholder?: string; maxLength?: number; step?: string; min?: number }) {
  return (
    <Wrap name={name} label={label} hint={hint}>
      {({ id, invalid, describedBy }) => (
        <input id={id} name={name} type={type} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder} maxLength={maxLength} step={step} min={min}
          aria-invalid={invalid} aria-describedby={describedBy} className={cn(input, "h-10", invalid ? "border-danger" : "border-line")} />
      )}
    </Wrap>
  );
}
export function TextArea({ name, label, hint, required, defaultValue, rows = 4, maxLength }: Common & { defaultValue?: string | null; rows?: number; maxLength?: number }) {
  return (
    <Wrap name={name} label={label} hint={hint}>
      {({ id, invalid, describedBy }) => (
        <textarea id={id} name={name} defaultValue={defaultValue ?? ""} required={required} rows={rows} maxLength={maxLength}
          aria-invalid={invalid} aria-describedby={describedBy} className={cn(input, "py-2", invalid ? "border-danger" : "border-line")} />
      )}
    </Wrap>
  );
}
export const useFormState = () => useContext(Ctx);

export function SelectField({ name, label, hint, required, defaultValue, value, onChange, options, emptyLabel }: Common & { defaultValue?: string | null; value?: string; onChange?: (v: string) => void; options: { value: string; label: string }[]; emptyLabel?: string }) {
  return (
    <Wrap name={name} label={label} hint={hint}>
      {({ id, invalid, describedBy }) => (
        <select id={id} name={name} {...(value !== undefined ? { value } : { defaultValue: defaultValue ?? "" })} onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          required={required} aria-invalid={invalid} aria-describedby={describedBy}
          className={cn(input, "h-10", invalid ? "border-danger" : "border-line")}>
          {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Wrap>
  );
}
export function CheckboxField({ name, label, hint, defaultChecked }: Common & { defaultChecked?: boolean }) {
  return (
    <Wrap name={name} label="" hint={hint}>
      {({ id, describedBy }) => (
        <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
          <input id={id} name={name} type="checkbox" defaultChecked={defaultChecked} aria-describedby={describedBy} className="h-4 w-4 rounded border-line accent-[var(--sb-primary)]" />{label}
        </label>
      )}
    </Wrap>
  );
}
export function CheckboxGroup({ name, label, options, defaultValues }: { name: string; label: string; options: { value: string; label: string }[]; defaultValues?: string[] }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      {options.length === 0 && <p className="text-sm text-muted">None available yet.</p>}
      <div className="grid gap-1.5 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={o.value} defaultChecked={defaultValues?.includes(o.value)} className="h-4 w-4 rounded border-line accent-[var(--sb-primary)]" />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
