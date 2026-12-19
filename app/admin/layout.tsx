import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { AdminNav, AdminNavFallback } from "@/components/admin/admin-nav";

// Static shell only. Authorization happens in each page and Server Action via adminContext().
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      <aside className="border-b border-line bg-bg p-4 lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="mb-4 flex items-center justify-between lg:mb-6"><Logo /><span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Admin</span></div>
        <Suspense fallback={<AdminNavFallback />}><AdminNav /></Suspense>
        <Link href="/" className="mt-4 hidden text-sm text-muted hover:text-ink lg:block">← View website</Link>
      </aside>
      <div className="min-w-0 flex-1 bg-surface/40 p-4 md:p-8">{children}</div>
    </div>
  );
}
