import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { DashboardNav, DashboardNavFallback } from "@/components/dashboard/dashboard-nav";
import { logoutAction } from "../(auth)/actions";

// Static shell. Each page calls requireUser() itself; the proxy redirect is only a convenience.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      <aside className="border-b border-line bg-bg p-4 lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="mb-4 lg:mb-6"><Logo /></div>
        <Suspense fallback={<DashboardNavFallback />}><DashboardNav /></Suspense>
        <div className="mt-4 hidden flex-col gap-2 text-sm lg:flex">
          <Link href="/courses" className="text-muted hover:text-ink">Browse courses</Link>
          <form action={logoutAction}><button className="text-muted hover:text-ink">Log out</button></form>
        </div>
      </aside>
      <div className="min-w-0 flex-1 bg-surface/40 p-4 md:p-8">{children}</div>
    </div>
  );
}
