import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-4" aria-busy="true">
      <Skeleton className="h-8 w-64" /><Skeleton className="h-5 w-80" /><Skeleton className="h-10 w-24" />
    </main>
  );
}
