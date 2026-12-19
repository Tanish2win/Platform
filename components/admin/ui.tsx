import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1"><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>{description && <p className="text-sm text-muted">{description}</p>}</div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

const tones = {
  green: "bg-success/10 text-success", gray: "bg-surface text-muted", amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  red: "bg-danger/10 text-danger", blue: "bg-primary/10 text-primary",
};
export function Badge({ tone = "gray", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", tones[tone])}>{children}</span>;
}

export const statusTone: Record<string, keyof typeof tones> = {
  published: "green", draft: "gray", archived: "amber", active: "green", suspended: "red",
  paid: "green", pending: "amber", failed: "red", cancelled: "gray", refunded: "red", partially_refunded: "amber",
  captured: "green", created: "gray", authorized: "blue",
};
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={statusTone[status] ?? "gray"}>{status.replace(/_/g, " ")}</Badge>;

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn("rounded-2xl border border-line bg-bg p-5", className)}>{children}</section>;
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string }) {
  const rows = Array.isArray(children) ? children.length : children ? 1 : 0;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-surface text-xs uppercase tracking-wide text-muted"><tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {rows === 0 && <p className="px-4 py-10 text-center text-sm text-muted">{empty ?? "Nothing here yet."}</p>}
    </div>
  );
}
export const Td = ({ children, className }: { children?: React.ReactNode; className?: string }) => <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: React.ReactNode; variant?: "primary" | "outline" }) {
  return (
    <Link href={href} className={cn("inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium",
      variant === "primary" ? "bg-primary text-white hover:bg-primary-hover" : "border border-line hover:bg-surface")}>{children}</Link>
  );
}

export function Pager({ base, page, totalPages, query }: { base: string; page: number; totalPages: number; query: Record<string, string> }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => { const sp = new URLSearchParams({ ...query, page: String(p) }); return `${base}?${sp}`; };
  const cls = "inline-flex h-9 items-center rounded-lg border border-line px-3 text-sm hover:bg-surface";
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm text-muted">
      <span>Page {page} of {totalPages}</span>
      <div className="flex gap-2">{page > 1 && <Link className={cls} href={href(page - 1)}>Previous</Link>}{page < totalPages && <Link className={cls} href={href(page + 1)}>Next</Link>}</div>
    </nav>
  );
}
