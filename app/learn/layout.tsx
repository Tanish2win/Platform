import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export default function LearnLayout({ children }: LayoutProps<"/learn">) {
  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/95 px-4 backdrop-blur">
        <Logo />
        <Link href="/dashboard/courses" className="text-sm font-medium text-muted hover:text-ink">← My courses</Link>
      </header>
      <div className="flex-1 bg-surface/40">{children}</div>
    </>
  );
}
