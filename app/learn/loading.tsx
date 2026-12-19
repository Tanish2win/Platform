import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 p-4 lg:grid-cols-[1fr_340px]" aria-busy="true">
      <div className="space-y-4"><Skeleton className="aspect-video w-full" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-24 w-full" /></div>
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
