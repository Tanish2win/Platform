import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <main className="flex flex-1 items-center justify-center bg-surface px-4 py-12" aria-busy="true">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-bg p-8">
        <Skeleton className="h-6 w-32" /><Skeleton className="h-8 w-56" />
        <Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" />
      </div>
    </main>
  );
}
