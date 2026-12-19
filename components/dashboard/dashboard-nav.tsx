"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, LayoutDashboard, ReceiptText, Settings } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/courses", label: "My courses", icon: BookOpen },
  { href: "/dashboard/resources", label: "My resources", icon: FileText },
  { href: "/dashboard/orders", label: "Orders", icon: ReceiptText },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];
const base = "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium";

export function DashboardNavFallback() {
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={cn(base, "text-muted hover:bg-surface hover:text-ink")}><Icon size={18} aria-hidden />{label}</Link>)}
    </nav>
  );
}

export function DashboardNav() {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(base, active ? "bg-primary text-white" : "text-muted hover:bg-surface hover:text-ink")}><Icon size={18} aria-hidden />{label}</Link>;
      })}
    </nav>
  );
}
