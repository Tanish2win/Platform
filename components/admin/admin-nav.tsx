"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, LayoutDashboard, ReceiptText, Settings2, Tag, Users } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const items = [
  { href: "/admin/integrations", label: "Integrations", icon: Settings2 },
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/courses", label: "Courses", icon: BookOpen },
  { href: "/admin/resources", label: "Resources", icon: FileText },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/site", label: "Site content", icon: Settings2 },
];

/** Same links without the active highlight; shown while the URL-aware nav streams in. */
export function AdminNavFallback() {
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface hover:text-ink">
          <Icon size={18} aria-hidden />{label}
        </Link>
      ))}
    </nav>
  );
}

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={cn("flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium", active ? "bg-primary text-white" : "text-muted hover:bg-surface hover:text-ink")}>
            <Icon size={18} aria-hidden />{label}
          </Link>
        );
      })}
    </nav>
  );
}
