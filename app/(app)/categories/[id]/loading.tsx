import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-40" />
      <Skeleton className="h-72" />
      <Skeleton className="h-32" />
      <Skeleton className="h-48" />
    </div>
  );
}
