import { cn } from "@/lib/utils/cn";

export function Field({
  label, name, errors, hint, className, ...input
}: { label: string; name: string; errors?: string[]; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = errors?.length ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      <input
        id={name} name={name} aria-invalid={!!errors?.length} aria-describedby={describedBy}
        className={cn(
          "h-10 w-full rounded-lg border bg-bg px-3 text-sm placeholder:text-muted",
          errors?.length ? "border-danger" : "border-line", className,
        )}
        {...input}
      />
      {errors?.length ? <p id={`${name}-error`} className="text-sm text-danger">{errors[0]}</p>
        : hint ? <p id={`${name}-hint`} className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
