import Link from "next/link";
import { getUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

const btn = "inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium";

/** Reads the session, so it always renders at request time inside a Suspense boundary. */
export async function AuthNav({ stacked = false }: { stacked?: boolean }) {
  const user = await getUser();
  const wrap = cn("flex gap-2", stacked && "flex-col");
  if (user) {
    return (
      <div className={wrap}>
        <Link href="/dashboard" className={cn(btn, "bg-primary text-white hover:bg-primary-hover")}>My dashboard</Link>
      </div>
    );
  }
  return (
    <div className={wrap}>
      <Link href="/login" className={cn(btn, "border border-line hover:bg-surface")}>Log in</Link>
      <Link href="/register" className={cn(btn, "bg-primary text-white hover:bg-primary-hover")}>Sign up</Link>
    </div>
  );
}
