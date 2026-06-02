import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-72" />
    </div>
  );
}
