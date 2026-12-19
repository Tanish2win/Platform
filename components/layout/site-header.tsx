import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { AuthNav } from "./auth-nav";

export const NAV_LINKS = [
  { href: "/courses", label: "Courses" },
  { href: "/classes", label: "Classes 9–12" },
  { href: "/library", label: "Library" },
  { href: "/youtube", label: "Videos" },
  { href: "/examinations", label: "Tests" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Suspense fallback={<div className="h-10 w-40" aria-hidden />}><AuthNav /></Suspense>
        </div>
        <div className="ml-auto lg:hidden">
          <MobileNav links={NAV_LINKS}>
            <Suspense fallback={null}><AuthNav stacked /></Suspense>
          </MobileNav>
        </div>
      </div>
    </header>
  );
}
